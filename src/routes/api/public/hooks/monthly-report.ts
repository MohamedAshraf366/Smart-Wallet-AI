import { createFileRoute } from "@tanstack/react-router";

/**
 * Monthly report cron endpoint.
 * Called by pg_cron on the 1st of each month. Iterates opted-in users and
 * sends via the shared server-only helper, which writes an audit row into
 * `monthly_report_logs` for the status UI.
 */
export const Route = createFileRoute("/api/public/hooks/monthly-report")({
  server: {
    handlers: {
      POST: async () => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { sendMonthlyReportForUser } = await import("@/lib/monthly-report-send.server");

        const { data: prefs, error: prefsErr } = await (supabaseAdmin as any)
          .from("notification_preferences")
          .select("user_id")
          .eq("monthly_report_email", true);
        if (prefsErr) {
          return Response.json({ ok: false, error: prefsErr.message }, { status: 500 });
        }

        let sent = 0;
        let skipped = 0;
        const errors: Array<{ user_id: string; error: string }> = [];
        let month = "";

        for (const row of prefs ?? []) {
          const userId = (row as any).user_id as string;
          const res = await sendMonthlyReportForUser({ userId });
          month = res.month;
          if (res.status === "sent") sent++;
          else if (res.status === "skipped") skipped++;
          else errors.push({ user_id: userId, error: res.error ?? "unknown" });
        }

        return Response.json({ ok: true, month, sent, skipped, errors });
      },
    },
  },
});
