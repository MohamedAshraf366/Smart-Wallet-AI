import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";


/**
 * Best-effort check that Lovable's managed email is usable for this project.
 * Uses only server-side signals available here — a green result means we could
 * find the API key and the email API accepted our credential; a red result
 * shows a clear reason (missing key / unauthorized / domain not verified).
 */
export const checkEmailSetup = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async (): Promise<{
    ok: boolean;
    reason?: string;
    detail?: string;
  }> => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) {
      return {
        ok: false,
        reason: "missing_api_key",
        detail: "LOVABLE_API_KEY غير مضبوط. تأكد من تفعيل خدمة البريد.",
      };
    }
    try {
      const res = await fetch("https://api.lovable.dev/email/domains", {
        method: "GET",
        headers: { Authorization: `Bearer ${key}` },
      });
      if (res.status === 401 || res.status === 403) {
        return {
          ok: false,
          reason: "unauthorized",
          detail: "مفتاح Lovable API غير صالح أو منتهي.",
        };
      }
      if (res.status === 404) {
        // Older accounts may not expose /domains — fall through to send-time verification.
        return { ok: true };
      }
      if (!res.ok) {
        return {
          ok: false,
          reason: "api_error",
          detail: `الخادم أعاد الحالة ${res.status}.`,
        };
      }
      const body: any = await res.json().catch(() => null);
      const domains: any[] = Array.isArray(body)
        ? body
        : Array.isArray(body?.domains)
          ? body.domains
          : Array.isArray(body?.data)
            ? body.data
            : [];
      if (domains.length === 0) {
        return {
          ok: false,
          reason: "no_domain",
          detail:
            "لم يتم إعداد أي نطاق إرسال بعد. أضف نطاقك من إعدادات البريد في Lovable Cloud قبل إرسال الرسائل.",
        };
      }
      const verified = domains.find((d: any) => {
        const s = String(d?.status ?? d?.verification_status ?? "").toLowerCase();
        return s === "active" || s === "verified";
      });
      if (!verified) {
        const first = domains[0];
        return {
          ok: false,
          reason: "not_verified",
          detail: `النطاق ${first?.domain ?? first?.name ?? "المُعرَّف"} غير مُتحقق منه بعد. أكمل DNS في إعدادات البريد.`,
        };
      }
      return { ok: true, detail: verified?.domain ?? verified?.name };
    } catch (e: any) {
      return {
        ok: false,
        reason: "network_error",
        detail: e?.message ?? "تعذّر الاتصال بخدمة البريد.",
      };
    }
  });

/**
 * Trigger a test monthly PDF report send for the current user right now.
 * Uses the same shared helper as the cron job, so it exercises the full path
 * (PDF generation → storage → email API) and produces a log row visible on the
 * status page.
 */
export const sendTestMonthlyReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { sendMonthlyReportForUser } = await import("@/lib/monthly-report-send.server");
    return sendMonthlyReportForUser({
      userId: context.userId,
      testRun: true,
    });
  });

/**
 * Retry a failed monthly report for the current user for a specific YYYY-MM.
 * Reuses the shared helper so a fresh log row is written for the new attempt.
 */
const RetryInput = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) });

export const retryMonthlyReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => RetryInput.parse(raw))
  .handler(async ({ data, context }) => {
    const { sendMonthlyReportForUser } = await import("@/lib/monthly-report-send.server");
    const [y, m] = data.month.split("-").map(Number);
    return sendMonthlyReportForUser({
      userId: context.userId,
      month: new Date(y, m - 1, 1),
      testRun: false,
    });
  });

