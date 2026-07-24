import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const LogInput = z.object({
  transaction_id: z.string().uuid().nullable().optional(),
  decision: z.enum(["saved", "discarded"]).default("saved"),
  confidence: z.number().nullable().optional(),
  before: z.object({
    merchant: z.string().nullable().optional(),
    date: z.string().nullable().optional(),
    amount: z.number().nullable().optional(),
    category: z.string().nullable().optional(),
  }),
  after: z.object({
    merchant: z.string().nullable().optional(),
    date: z.string().nullable().optional(),
    amount: z.number().nullable().optional(),
    category: z.string().nullable().optional(),
  }),
});

/**
 * Log a diff between the AI's initial OCR output and the values the user
 * saved. Records which fields the user actually changed so we can spot
 * systematic mistakes and improve future scans.
 */
export const logOcrReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => LogInput.parse(raw))
  .handler(async ({ data, context }) => {
    const changed: string[] = [];
    if ((data.before.merchant ?? "") !== (data.after.merchant ?? "")) changed.push("merchant");
    if ((data.before.date ?? "") !== (data.after.date ?? "")) changed.push("date");
    if (Number(data.before.amount ?? 0) !== Number(data.after.amount ?? 0)) changed.push("amount");
    if ((data.before.category ?? "") !== (data.after.category ?? "")) changed.push("category");

    const { error } = await (context.supabase as any)
      .from("ocr_review_log")
      .insert({
        user_id: context.userId,
        transaction_id: data.transaction_id ?? null,
        decision: data.decision,
        confidence: data.confidence ?? null,
        merchant_before: data.before.merchant ?? null,
        merchant_after: data.after.merchant ?? null,
        date_before: data.before.date ?? null,
        date_after: data.after.date ?? null,
        amount_before: data.before.amount ?? null,
        amount_after: data.after.amount ?? null,
        category_before: data.before.category ?? null,
        category_after: data.after.category ?? null,
        changed_fields: changed,
      });
    if (error) return { ok: false as const, error: error.message };
    return { ok: true as const, changed };
  });

/**
 * Bulk retry monthly report sending for the current user across a YYYY-MM
 * range. Only re-runs months whose latest log row for the user is `failed`
 * (or missing) inside the requested window.
 */
const BulkRetryInput = z.object({
  from: z.string().regex(/^\d{4}-\d{2}$/),
  to: z.string().regex(/^\d{4}-\d{2}$/),
});

function monthsBetween(from: string, to: string): string[] {
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  const out: string[] = [];
  let y = fy;
  let m = fm;
  // Cap at 24 months to avoid runaway operations
  for (let i = 0; i < 24; i++) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    if (y === ty && m === tm) break;
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    if (y > ty || (y === ty && m > tm)) break;
  }
  return out;
}

export const bulkRetryMonthlyReports = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => BulkRetryInput.parse(raw))
  .handler(async ({ data, context }) => {
    if (data.from > data.to) {
      return { ok: false as const, error: "نطاق التاريخ غير صالح." };
    }
    const months = monthsBetween(data.from, data.to);

    // Find failed months in range for this user (via RLS-scoped client)
    const { data: rows, error } = await (context.supabase as any)
      .from("monthly_report_logs")
      .select("month, status, created_at")
      .in("month", months)
      .order("created_at", { ascending: false });
    if (error) return { ok: false as const, error: error.message };

    const latestByMonth = new Map<string, string>();
    for (const r of rows ?? []) {
      if (!latestByMonth.has(r.month)) latestByMonth.set(r.month, r.status);
    }
    const targets = months.filter((m) => latestByMonth.get(m) !== "sent");
    if (targets.length === 0) {
      return { ok: true as const, attempted: 0, sent: 0, failed: 0, results: [] };
    }

    const { sendMonthlyReportForUser } = await import(
      "@/lib/monthly-report-send.server"
    );
    const results: { month: string; ok: boolean; status: string; error?: string }[] = [];
    let sent = 0;
    let failed = 0;
    for (const m of targets) {
      const [y, mm] = m.split("-").map(Number);
      const res = await sendMonthlyReportForUser({
        userId: context.userId,
        month: new Date(y, mm - 1, 1),
        testRun: false,
      });
      if (res.status === "sent") sent++;
      else failed++;
      results.push({ month: m, ok: res.ok, status: res.status, error: res.error });
    }
    return { ok: true as const, attempted: targets.length, sent, failed, results };
  });
