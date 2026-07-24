import { generateMonthlyReportPdf } from "@/lib/monthly-report-pdf";

/**
 * Server-only helper that generates the monthly report PDF for a single user,
 * uploads it to storage, emails a signed download link via Lovable's managed
 * email API, and writes a row into `monthly_report_logs` for audit / status UI.
 *
 * Returns the log outcome (never throws).
 */
export async function sendMonthlyReportForUser(opts: {
  userId: string;
  month?: Date; // defaults to previous month
  testRun?: boolean;
  overrideEmail?: string;
}): Promise<{
  ok: boolean;
  status: "sent" | "skipped" | "failed";
  error?: string;
  pdf_url?: string;
  month: string;
}> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const testRun = !!opts.testRun;

  const now = new Date();
  const monthStart =
    opts.month ?? new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const monthEnd = new Date(
    monthStart.getFullYear(),
    monthStart.getMonth() + 1,
    1,
  );
  const label = monthStart.toISOString().slice(0, 7);

  const writeLog = async (
    status: "sent" | "skipped" | "failed",
    extra: { error?: string; pdf_url?: string } = {},
  ) => {
    await (supabaseAdmin as any).from("monthly_report_logs").insert({
      user_id: opts.userId,
      month: label,
      status,
      test_run: testRun,
      error: extra.error ?? null,
      pdf_url: extra.pdf_url ?? null,
    });
  };

  const lovableKey = process.env.LOVABLE_API_KEY;
  if (!lovableKey) {
    const error = "LOVABLE_API_KEY غير مضبوط على الخادم.";
    await writeLog("failed", { error });
    return { ok: false, status: "failed", error, month: label };
  }

  try {
    let email = opts.overrideEmail;
    if (!email) {
      const { data: userRes } = await (supabaseAdmin as any).auth.admin.getUserById(
        opts.userId,
      );
      email = userRes?.user?.email;
    }
    if (!email) {
      const error = "لا يوجد بريد مسجل لهذا الحساب.";
      await writeLog("skipped", { error });
      return { ok: false, status: "skipped", error, month: label };
    }

    const { data: txs } = await (supabaseAdmin as any)
      .from("transactions")
      .select("*")
      .eq("user_id", opts.userId)
      .gte("occurred_at", monthStart.toISOString())
      .lt("occurred_at", monthEnd.toISOString());

    const { data: wallets } = await (supabaseAdmin as any)
      .from("wallets")
      .select("*")
      .eq("user_id", opts.userId);

    const blob = generateMonthlyReportPdf({
      transactions: (txs as any) ?? [],
      wallets: (wallets as any) ?? [],
      month: monthStart,
      userName: email,
    });
    const bytes = new Uint8Array(await blob.arrayBuffer());

    const path = `reports/${opts.userId}/${label}${testRun ? "-test" : ""}.pdf`;
    const { error: upErr } = await (supabaseAdmin as any).storage
      .from("invoices")
      .upload(path, bytes, { contentType: "application/pdf", upsert: true });
    if (upErr) throw upErr;

    const { data: signed, error: signErr } = await (supabaseAdmin as any).storage
      .from("invoices")
      .createSignedUrl(path, 60 * 60 * 24 * 30);
    if (signErr || !signed) throw signErr ?? new Error("تعذر إنشاء رابط التنزيل.");

    const income = ((txs as any[]) ?? [])
      .filter((t) => t.type === "income")
      .reduce((s, t) => s + Number(t.amount), 0);
    const expense = ((txs as any[]) ?? [])
      .filter((t) => t.type === "expense")
      .reduce((s, t) => s + Number(t.amount), 0);
    const net = income - expense;

    const monthLabelAr = monthStart.toLocaleDateString("ar-EG", {
      month: "long",
      year: "numeric",
    });
    const subjectPrefix = testRun ? "[تجريبي] " : "";

    const html = `<!doctype html><html dir="rtl" lang="ar"><body style="margin:0;background:#ffffff;font-family:Arial,sans-serif;color:#1a1a2e;">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px;">
    <h1 style="margin:0 0 8px;font-size:22px;">${subjectPrefix}تقريرك الشهري — ${monthLabelAr}</h1>
    <p style="margin:0 0 20px;color:#4b4b6a;">Smart Wallet Pro AI</p>
    <div style="background:#f5f3ff;border-radius:12px;padding:16px;margin-bottom:20px;">
      <div style="display:flex;justify-content:space-between;padding:6px 0;">
        <span>إجمالي الدخل</span><strong>${income.toFixed(2)} ج.م</strong>
      </div>
      <div style="display:flex;justify-content:space-between;padding:6px 0;">
        <span>إجمالي المصروفات</span><strong>${expense.toFixed(2)} ج.م</strong>
      </div>
      <div style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px solid #ddd6fe;margin-top:6px;">
        <span>صافي التوفير</span><strong style="color:${net >= 0 ? "#059669" : "#dc2626"};">${net.toFixed(2)} ج.م</strong>
      </div>
    </div>
    <p style="margin:0 0 20px;">تقريرك الكامل بصيغة PDF متاح للتنزيل خلال 30 يوماً:</p>
    <p style="margin:0 0 24px;">
      <a href="${signed.signedUrl}" style="display:inline-block;background:#8b5cf6;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:9999px;font-weight:bold;">تنزيل تقرير PDF</a>
    </p>
    <p style="font-size:12px;color:#8888a8;margin:0;">${testRun ? "هذه رسالة تجريبية أرسلتها من صفحة تفضيلات الإشعارات." : "لإيقاف هذه الرسائل، افتح تفضيلات الإشعارات في التطبيق."}</p>
  </div>
</body></html>`;

    const emailRes = await fetch("https://api.lovable.dev/email/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${lovableKey}`,
      },
      body: JSON.stringify({
        to: email,
        subject: `${subjectPrefix}تقريرك الشهري — ${monthLabelAr}`,
        html,
        idempotency_key: `monthly-report-${opts.userId}-${label}${testRun ? "-test-" + Date.now() : ""}`,
      }),
    });

    if (!emailRes.ok) {
      const body = await emailRes.text().catch(() => "");
      let msg = `فشل الإرسال (${emailRes.status})`;
      if (emailRes.status === 424 || /domain/i.test(body)) {
        msg = "نطاق الإرسال غير مُهيّأ أو لم يُتحقّق منه بعد. راجع إعدادات البريد.";
      } else if (body) {
        msg = `${msg}: ${body.slice(0, 200)}`;
      }
      await writeLog("failed", { error: msg, pdf_url: signed.signedUrl });
      return { ok: false, status: "failed", error: msg, pdf_url: signed.signedUrl, month: label };
    }

    await writeLog("sent", { pdf_url: signed.signedUrl });
    return { ok: true, status: "sent", pdf_url: signed.signedUrl, month: label };
  } catch (e: any) {
    const error = e?.message ?? String(e);
    await writeLog("failed", { error });
    return { ok: false, status: "failed", error, month: label };
  }
}
