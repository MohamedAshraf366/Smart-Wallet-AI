import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import {
  CheckCircle2,
  XCircle,
  MinusCircle,
  Bell,
  FileText,
  ExternalLink,
  RefreshCw,
  Download,
  Filter,
  Radio,
  Layers,
  ChevronDown,
  ChevronUp,
  FileDown,
  UploadCloud,
  Mail,
  Circle,
  Search,
  FileSpreadsheet,
  ScrollText,
  Eye,
  EyeOff,
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { retryMonthlyReport } from "@/lib/email-admin.functions";
import { bulkRetryMonthlyReports } from "@/lib/ocr-review.functions";

type AuditEntry = {
  id: string;
  user_id: string;
  user_email: string | null;
  month: string;
  kind: "single" | "bulk";
  at: string;
  ok: boolean;
  status?: string;
  error?: string | null;
};
const AUDIT_KEY = "mr:retry-audit:v1";
function readAudit(): AuditEntry[] {
  try {
    return JSON.parse(localStorage.getItem(AUDIT_KEY) ?? "[]") as AuditEntry[];
  } catch {
    return [];
  }
}
function appendAudit(entry: AuditEntry) {
  const all = readAudit();
  all.unshift(entry);
  localStorage.setItem(AUDIT_KEY, JSON.stringify(all.slice(0, 500)));
}

export const Route = createFileRoute("/monthly-report-status")({
  head: () => ({
    meta: [
      { title: "حالة التقرير الشهري — Smart Wallet Pro AI" },
      {
        name: "description",
        content: "سجل تشغيل التقرير الشهري التلقائي: نجاح، فشل، وسبب الخطأ إن وُجد.",
      },
    ],
  }),
  component: MonthlyReportStatusPage,
});

type LogStatus = "sent" | "skipped" | "failed";

type LogRow = {
  id: string;
  month: string;
  status: LogStatus;
  error: string | null;
  pdf_url: string | null;
  test_run: boolean;
  created_at: string;
};

function StatusPill({ status }: { status: LogStatus }) {
  if (status === "sent")
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
        <CheckCircle2 className="w-4 h-4" /> تم الإرسال
      </span>
    );
  if (status === "failed")
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-400">
        <XCircle className="w-4 h-4" /> فشل
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400">
      <MinusCircle className="w-4 h-4" /> تم التخطي
    </span>
  );
}

function csvEsc(v: unknown) {
  const s = v == null ? "" : String(v);
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function exportLogsCsv(rows: LogRow[]) {
  const statusLabel: Record<LogStatus, string> = {
    sent: "تم الإرسال",
    failed: "فشل",
    skipped: "تم التخطي",
  };
  const dateFmt = new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const lines = ["sep=;", "التاريخ;الشهر;الحالة;تجريبي;سبب الفشل;رابط PDF"];
  for (const r of rows) {
    lines.push(
      [
        csvEsc(dateFmt.format(new Date(r.created_at))),
        csvEsc(r.month),
        csvEsc(statusLabel[r.status]),
        csvEsc(r.test_run ? "نعم" : "لا"),
        csvEsc(r.error ?? ""),
        csvEsc(r.pdf_url ?? ""),
      ].join(";"),
    );
  }
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `monthly-report-logs-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportStagesJson(rows: LogRow[]) {
  const payload = rows.map((r) => {
    const hasPdfUrl = !!r.pdf_url;
    const sent = r.status === "sent";
    const failed = r.status === "failed";
    const skipped = r.status === "skipped";
    const stageState = (ok: boolean, mayFail: boolean) =>
      skipped ? "skip" : ok ? "ok" : mayFail && failed ? "fail" : "pending";
    return {
      id: r.id,
      month: r.month,
      status: r.status,
      test_run: r.test_run,
      created_at: r.created_at,
      error: r.error,
      stages: [
        {
          key: "pdf",
          label: "توليد ملف PDF",
          state: stageState(hasPdfUrl || sent, true),
          inputs: { month: r.month, test_run: r.test_run },
          outputs: { generated: hasPdfUrl || sent },
        },
        {
          key: "upload",
          label: "رفع إلى التخزين",
          state: stageState(hasPdfUrl, true),
          inputs: { bucket: "invoices" },
          outputs: { pdf_url: r.pdf_url },
        },
        {
          key: "email",
          label: "إرسال البريد",
          state: sent ? "ok" : skipped ? "skip" : failed && hasPdfUrl ? "fail" : failed ? "skip" : "pending",
          inputs: { attachment: r.pdf_url },
          outputs: { delivered: sent, error: failed ? r.error : null },
        },
      ],
    };
  });
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `monthly-report-stages-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportStagesCsv(rows: LogRow[]) {
  const dateFmt = new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const lines = [
    "sep=;",
    "التاريخ;الشهر;المرحلة;الحالة;المدخلات;المخرجات;سبب الفشل",
  ];
  for (const r of rows) {
    const hasPdfUrl = !!r.pdf_url;
    const sent = r.status === "sent";
    const failed = r.status === "failed";
    const skipped = r.status === "skipped";
    const stages: Array<[string, string, unknown, unknown]> = [
      [
        "توليد PDF",
        skipped ? "تخطي" : hasPdfUrl || sent ? "نجاح" : failed ? "فشل" : "معلق",
        { month: r.month, test_run: r.test_run },
        { generated: hasPdfUrl || sent },
      ],
      [
        "رفع للتخزين",
        skipped ? "تخطي" : hasPdfUrl ? "نجاح" : failed ? "فشل" : "معلق",
        { bucket: "invoices" },
        { pdf_url: r.pdf_url },
      ],
      [
        "إرسال البريد",
        sent ? "نجاح" : skipped ? "تخطي" : failed && hasPdfUrl ? "فشل" : failed ? "تخطي" : "معلق",
        { attachment: r.pdf_url },
        { delivered: sent },
      ],
    ];
    for (const [label, state, inp, out] of stages) {
      lines.push(
        [
          csvEsc(dateFmt.format(new Date(r.created_at))),
          csvEsc(r.month),
          csvEsc(label),
          csvEsc(state),
          csvEsc(JSON.stringify(inp)),
          csvEsc(JSON.stringify(out)),
          csvEsc(r.error ?? ""),
        ].join(";"),
      );
    }
  }
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `monthly-report-stages-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportStagesXlsx(rows: LogRow[]) {
  const dateFmt = new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const data: Record<string, unknown>[] = [];
  for (const r of rows) {
    const hasPdfUrl = !!r.pdf_url;
    const sent = r.status === "sent";
    const failed = r.status === "failed";
    const skipped = r.status === "skipped";
    const mkRow = (label: string, state: string, inp: unknown, out: unknown) => ({
      "التاريخ": dateFmt.format(new Date(r.created_at)),
      "الشهر": r.month,
      "المرحلة": label,
      "الحالة": state,
      "المدخلات": JSON.stringify(inp),
      "المخرجات": JSON.stringify(out),
      "رابط PDF": r.pdf_url ?? "",
      "رابط التخزين": r.pdf_url ?? "",
      "سبب الفشل": r.error ?? "",
    });
    data.push(
      mkRow(
        "توليد PDF",
        skipped ? "تخطي" : hasPdfUrl || sent ? "نجاح" : failed ? "فشل" : "معلق",
        { month: r.month, test_run: r.test_run },
        { generated: hasPdfUrl || sent },
      ),
      mkRow(
        "رفع للتخزين",
        skipped ? "تخطي" : hasPdfUrl ? "نجاح" : failed ? "فشل" : "معلق",
        { bucket: "invoices" },
        { pdf_url: r.pdf_url },
      ),
      mkRow(
        "إرسال البريد",
        sent ? "نجاح" : skipped ? "تخطي" : failed && hasPdfUrl ? "فشل" : failed ? "تخطي" : "معلق",
        { attachment: r.pdf_url },
        { delivered: sent },
      ),
    );
  }
  const ws = XLSX.utils.json_to_sheet(data);
  ws["!cols"] = [
    { wch: 20 }, { wch: 10 }, { wch: 16 }, { wch: 10 },
    { wch: 40 }, { wch: 40 }, { wch: 50 }, { wch: 50 }, { wch: 40 },
  ];
  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };
  XLSX.utils.book_append_sheet(wb, ws, "Stages");
  XLSX.writeFile(wb, `monthly-report-stages-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

function exportAuditCsv(entries: AuditEntry[]) {
  const dateFmt = new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const lines = ["sep=;", "الوقت;المستخدم;الشهر;النوع;النتيجة;الحالة;سبب الفشل"];
  for (const e of entries) {
    lines.push(
      [
        csvEsc(dateFmt.format(new Date(e.at))),
        csvEsc(e.user_email ?? e.user_id),
        csvEsc(e.month),
        csvEsc(e.kind === "bulk" ? "جماعية" : "فردية"),
        csvEsc(e.ok ? "نجاح" : "فشل"),
        csvEsc(e.status ?? ""),
        csvEsc(e.error ?? ""),
      ].join(";"),
    );
  }
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `retry-audit-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportAuditJson(entries: AuditEntry[]) {
  const blob = new Blob([JSON.stringify(entries, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `retry-audit-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function StagesPanel({
  row,
  onRetry,
  retrying,
}: {
  row: LogRow;
  onRetry: (month: string) => void;
  retrying: boolean;
}) {
  const hasPdfUrl = !!row.pdf_url;
  const sent = row.status === "sent";
  const failed = row.status === "failed";
  const skipped = row.status === "skipped";

  const stages: Array<{
    key: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    state: "ok" | "fail" | "skip" | "pending";
    hint?: string;
    inputs: Record<string, unknown>;
    outputs: Record<string, unknown>;
  }> = [
    {
      key: "pdf",
      label: "توليد ملف PDF",
      icon: FileDown,
      state: skipped ? "skip" : hasPdfUrl || sent ? "ok" : failed ? "fail" : "pending",
      inputs: { الشهر: row.month, تجريبي: row.test_run },
      outputs: { "تم التوليد": hasPdfUrl || sent },
    },
    {
      key: "upload",
      label: "رفع إلى التخزين",
      icon: UploadCloud,
      state: skipped ? "skip" : hasPdfUrl ? "ok" : failed ? "fail" : "pending",
      inputs: { "الحاوية": "invoices" },
      outputs: { "رابط PDF": row.pdf_url ?? "—" },
    },
    {
      key: "email",
      label: "إرسال البريد",
      icon: Mail,
      state: sent ? "ok" : skipped ? "skip" : failed && hasPdfUrl ? "fail" : failed ? "skip" : "pending",
      hint: failed ? row.error ?? undefined : undefined,
      inputs: { "المرفق": row.pdf_url ? "PDF مرفق" : "لا يوجد" },
      outputs: { "تم التسليم": sent, "الخطأ": failed ? row.error ?? null : null },
    },
  ];

  const time = new Date(row.created_at).toLocaleString("ar-EG", {
    dateStyle: "medium",
    timeStyle: "medium",
  });

  const [stageFilter, setStageFilter] = useState<"all" | "ok" | "fail" | "skip" | "pending">("all");
  const [stageQuery, setStageQuery] = useState("");
  const [showPdf, setShowPdf] = useState(false);
  const visible = stages.filter((s) => {
    if (stageFilter !== "all" && s.state !== stageFilter) return false;
    if (stageQuery) {
      const q = stageQuery.toLowerCase();
      if (!(s.label + " " + (s.hint ?? "")).toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="mt-3 bg-background/30 border border-border/50 rounded-lg p-3">
      <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
        <div className="text-[11px] text-muted-foreground">سجل المعالجة — {time}</div>
        {row.status === "failed" && (
          <button
            onClick={() => onRetry(row.month)}
            disabled={retrying}
            className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-full border border-primary/60 text-primary hover:bg-primary/10 disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${retrying ? "animate-spin" : ""}`} />
            {retrying ? "جاري المحاولة..." : "إعادة تنفيذ المرحلة"}
          </button>
        )}
      </div>
      <div className="flex items-center gap-2 mb-2 flex-wrap">
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value as any)}
          className="text-[11px] bg-background/40 border border-border rounded px-2 py-1 outline-none"
        >
          <option value="all">كل المراحل</option>
          <option value="ok">الناجحة فقط</option>
          <option value="fail">الفاشلة فقط</option>
          <option value="skip">المتخطاة</option>
          <option value="pending">المعلقة</option>
        </select>
        <div className="flex items-center gap-1 bg-background/40 border border-border rounded px-2 py-1 flex-1 min-w-[160px]">
          <Search className="w-3 h-3 text-muted-foreground" />
          <input
            value={stageQuery}
            onChange={(e) => setStageQuery(e.target.value)}
            placeholder="بحث في المراحل أو سبب الفشل..."
            className="text-[11px] bg-transparent outline-none flex-1 min-w-0"
          />
        </div>
        {hasPdfUrl && (
          <button
            onClick={() => setShowPdf((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded border border-border hover:bg-muted"
          >
            {showPdf ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            {showPdf ? "إخفاء المعاينة" : "معاينة PDF"}
          </button>
        )}
      </div>
      {showPdf && row.pdf_url && (
        <div className="mb-3 border border-border rounded overflow-hidden bg-background/50">
          <iframe
            src={row.pdf_url}
            title={`PDF preview ${row.month}`}
            className="w-full h-[420px]"
          />
        </div>
      )}
      {visible.length === 0 ? (
        <div className="text-[11px] text-muted-foreground py-2">لا توجد مراحل مطابقة.</div>
      ) : (
      <ol className="space-y-2">
        {visible.map((s) => {
          const color =
            s.state === "ok"
              ? "text-emerald-400"
              : s.state === "fail"
                ? "text-rose-400"
                : s.state === "skip"
                  ? "text-amber-400"
                  : "text-muted-foreground";
          const Badge =
            s.state === "ok"
              ? CheckCircle2
              : s.state === "fail"
                ? XCircle
                : s.state === "skip"
                  ? MinusCircle
                  : Circle;
          const Icon = s.icon;
          return (
            <li key={s.key} className="flex items-start gap-2 text-xs">
              <Badge className={`w-4 h-4 mt-0.5 ${color}`} />
              <Icon className="w-4 h-4 mt-0.5 text-muted-foreground" />
              <div className="flex-1 min-w-0">
                <div className={`font-semibold ${color}`}>{s.label}</div>
                {s.hint && (
                  <div className="text-[11px] text-rose-400 break-words mt-0.5">{s.hint}</div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-1.5">
                  <div className="bg-background/40 border border-border/40 rounded p-1.5">
                    <div className="text-[10px] text-muted-foreground mb-0.5">المدخلات</div>
                    <pre className="text-[10px] leading-tight whitespace-pre-wrap break-words text-foreground/80">
{JSON.stringify(s.inputs, null, 0)}
                    </pre>
                  </div>
                  <div className="bg-background/40 border border-border/40 rounded p-1.5">
                    <div className="text-[10px] text-muted-foreground mb-0.5">المخرجات</div>
                    <pre className="text-[10px] leading-tight whitespace-pre-wrap break-words text-foreground/80">
{JSON.stringify(s.outputs, null, 0)}
                    </pre>
                    {s.key !== "pdf" && row.pdf_url && (
                      <a
                        href={row.pdf_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-[10px] text-primary hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        {s.key === "upload" ? "رابط التخزين" : "المرفق"}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      )}
    </div>
  );
}


function MonthlyReportStatusPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const retry = useServerFn(retryMonthlyReport);
  const bulkRetry = useServerFn(bulkRetryMonthlyReports);
  const [retrying, setRetrying] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | LogStatus>("all");
  const [errorQuery, setErrorQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [live, setLive] = useState(false);
  const [bulkFrom, setBulkFrom] = useState("");
  const [bulkTo, setBulkTo] = useState("");
  const [bulkConfirm, setBulkConfirm] = useState(false);
  const [bulkRunning, setBulkRunning] = useState(false);
  const [bulkSummary, setBulkSummary] = useState<
    { attempted: number; sent: number; failed: number } | null
  >(null);

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  // Dedupe toasts: track last notified status per row id so duplicate Realtime
  // events for the same operation don't re-fire the same toast.
  const notifiedRef = useRef<Map<string, string>>(new Map());
  // Idempotency lock: months currently retrying + cooldown window to block
  // rapid re-clicks and Realtime-triggered re-runs.
  const inFlightRef = useRef<Set<string>>(new Set());
  const cooldownRef = useRef<Map<string, number>>(new Map());
  const bulkLockRef = useRef<boolean>(false);
  const [auditVersion, setAuditVersion] = useState(0);
  const audit = useMemo(() => readAudit(), [auditVersion]);

  // Live updates via Supabase Realtime on monthly_report_logs
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`monthly_report_logs:${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "monthly_report_logs",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          qc.invalidateQueries({ queryKey: ["monthly_report_logs", user.id] });
          if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
            const row = (payload.new ?? {}) as Partial<LogRow>;
            const month = row.month ?? "";
            const id = row.id ?? `${month}:${row.created_at ?? ""}`;
            const status = row.status ?? "";
            if (!status) return;
            const prev = notifiedRef.current.get(id);
            if (prev === status) return;
            notifiedRef.current.set(id, status);
            if (status === "sent") {
              toast.success(`تم إرسال تقرير ${month} بنجاح`, {
                id: `mr:${id}:sent`,
                description: row.test_run ? "تشغيل تجريبي" : undefined,
              });
            } else if (status === "failed") {
              toast.error(`فشل تقرير ${month}`, {
                id: `mr:${id}:failed`,
                description: row.error ?? undefined,
              });
            } else if (status === "skipped") {
              toast(`تم تخطي تقرير ${month}`, {
                id: `mr:${id}:skipped`,
                description: row.error ?? undefined,
              });
            }
          }
        },
      )
      .subscribe((s) => {
        setLive(s === "SUBSCRIBED");
      });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, qc]);

  const { data, isLoading } = useQuery({
    queryKey: ["monthly_report_logs", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<LogRow[]> => {
      const { data, error } = await (supabase as any)
        .from("monthly_report_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as LogRow[];
    },
  });

  if (!user) {
    return (
      <DashboardLayout title="حالة التقرير الشهري">
        <div className="card-glass rounded-2xl p-8 text-center">
          <Bell className="w-8 h-8 mx-auto mb-3 text-primary" />
          <div className="font-display font-bold mb-2">سجّل الدخول لعرض السجل</div>
          <Link
            to="/auth"
            className="inline-block gradient-primary text-primary-foreground text-sm font-semibold px-5 py-2 rounded-full shadow-glow"
          >
            تسجيل الدخول
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const rows = data ?? [];
  const last = rows[0];

  const filtered = useMemo(() => {
    const from = dateFrom ? new Date(dateFrom + "T00:00:00").getTime() : null;
    const to = dateTo ? new Date(dateTo + "T23:59:59").getTime() : null;
    const q = errorQuery.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      const t = new Date(r.created_at).getTime();
      if (from != null && t < from) return false;
      if (to != null && t > to) return false;
      if (q && !(r.error ?? "").toLowerCase().includes(q)) return false;
      return true;
    });
  }, [rows, statusFilter, errorQuery, dateFrom, dateTo]);

  const doRetry = useCallback(
    async (month: string) => {
      const now = Date.now();
      const cool = cooldownRef.current.get(month) ?? 0;
      if (inFlightRef.current.has(month)) {
        toast.info(`محاولة ${month} قيد التنفيذ بالفعل`);
        return;
      }
      if (now - cool < 5000) {
        toast.info(`تم تنفيذ محاولة ${month} للتو — الرجاء الانتظار قليلاً`);
        return;
      }
      inFlightRef.current.add(month);
      setRetrying(month);
      let ok = false;
      let status: string | undefined;
      let error: string | null | undefined;
      try {
        const res: any = await retry({ data: { month } });
        ok = !!res?.ok;
        status = res?.status;
        error = res?.error ?? null;
        await qc.invalidateQueries({ queryKey: ["monthly_report_logs"] });
      } catch (e: any) {
        ok = false;
        error = e?.message ?? String(e);
      } finally {
        cooldownRef.current.set(month, Date.now());
        inFlightRef.current.delete(month);
        setRetrying(null);
        appendAudit({
          id: crypto.randomUUID(),
          user_id: user?.id ?? "",
          user_email: user?.email ?? null,
          month,
          kind: "single",
          at: new Date().toISOString(),
          ok,
          status,
          error,
        });
        setAuditVersion((v) => v + 1);
      }
    },
    [retry, qc, user],
  );

  return (
    <DashboardLayout
      title="حالة التقرير الشهري"
      subtitle="آخر عمليات إرسال التقرير الشهري ونتائجها"
    >
      <div className="card-glass rounded-2xl p-5 mb-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="text-xs text-muted-foreground flex items-center gap-2">
              آخر تشغيل
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                  live
                    ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-400"
                    : "bg-muted/40 border-border text-muted-foreground"
                }`}
                title={live ? "متصل بالتحديثات الحية" : "غير متصل بالتحديثات الحية"}
              >
                <Radio className={`w-3 h-3 ${live ? "animate-pulse" : ""}`} />
                {live ? "مباشر" : "غير مباشر"}
              </span>
            </div>
            <div className="font-display font-bold mt-1">
              {last
                ? new Date(last.created_at).toLocaleString("ar-EG", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })
                : "لا يوجد تشغيل بعد"}
            </div>
          </div>
          {last && <StatusPill status={last.status} />}
        </div>
        {last?.error && (
          <div className="mt-3 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg p-3">
            {last.error}
          </div>
        )}
        <div className="mt-4 flex gap-3 text-sm">
          <Link
            to="/notification-preferences"
            className="inline-flex items-center gap-1 text-primary hover:underline"
          >
            <Bell className="w-4 h-4" /> تعديل التفضيلات وإرسال تجريبي
          </Link>
        </div>
      </div>

      <div className="card-glass rounded-2xl p-5 mb-6">
        <div className="flex items-center gap-2 mb-3 text-sm font-semibold">
          <Layers className="w-4 h-4 text-primary" /> إعادة محاولة جماعية للتقارير الفاشلة
        </div>
        <p className="text-xs text-muted-foreground mb-3">
          حدّد نطاقًا شهريًا (YYYY-MM) لإعادة محاولة كل الأشهر الفاشلة أو غير المرسلة داخله. سيتم
          تخطي الأشهر التي تم إرسالها بنجاح بالفعل.
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 items-end">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">من شهر</label>
            <input
              type="month"
              value={bulkFrom}
              onChange={(e) => setBulkFrom(e.target.value)}
              className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">إلى شهر</label>
            <input
              type="month"
              value={bulkTo}
              onChange={(e) => setBulkTo(e.target.value)}
              className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="md:col-span-2 flex gap-2 justify-end">
            <button
              disabled={!bulkFrom || !bulkTo || bulkRunning}
              onClick={() => setBulkConfirm(true)}
              className="inline-flex items-center gap-1 text-xs px-4 py-2 rounded-lg gradient-primary text-primary-foreground font-semibold disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${bulkRunning ? "animate-spin" : ""}`} />
              {bulkRunning ? "جاري التنفيذ..." : "بدء إعادة المحاولة"}
            </button>
          </div>
        </div>
        {bulkSummary && (
          <div className="mt-3 text-xs bg-background/30 border border-border/50 rounded-lg p-3">
            آخر تشغيل: تم محاولة {bulkSummary.attempted} أشهر — نجاح {bulkSummary.sent} · فشل{" "}
            {bulkSummary.failed}
          </div>
        )}
      </div>

      {bulkConfirm && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur p-4">
          <div className="card-glass rounded-2xl p-6 w-full max-w-md">
            <h3 className="font-display font-bold text-lg mb-2">تأكيد إعادة المحاولة الجماعية</h3>
            <p className="text-sm text-muted-foreground mb-4">
              سيتم محاولة إرسال تقارير الأشهر الفاشلة/غير المرسلة بين{" "}
              <span className="font-semibold text-foreground">{bulkFrom}</span> و{" "}
              <span className="font-semibold text-foreground">{bulkTo}</span>. قد يستغرق ذلك عدة ثوانٍ
              لكل شهر.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setBulkConfirm(false)}
                className="flex-1 py-2 rounded-lg border border-border text-sm font-semibold"
              >
                إلغاء
              </button>
              <button
                onClick={async () => {
                  if (bulkLockRef.current) {
                    toast.info("عملية جماعية قيد التنفيذ بالفعل");
                    return;
                  }
                  bulkLockRef.current = true;
                  setBulkConfirm(false);
                  setBulkRunning(true);
                  setBulkSummary(null);
                  let ok = false;
                  let error: string | null = null;
                  let summary: { attempted: number; sent: number; failed: number } | null = null;
                  try {
                    const res = await bulkRetry({
                      data: { from: bulkFrom, to: bulkTo },
                    });
                    if (res.ok) {
                      summary = {
                        attempted: res.attempted,
                        sent: res.sent,
                        failed: res.failed,
                      };
                      setBulkSummary(summary);
                      ok = true;
                    } else {
                      error = (res as any).error ?? "فشلت العملية";
                    }
                    await qc.invalidateQueries({ queryKey: ["monthly_report_logs"] });
                  } catch (e: any) {
                    error = e?.message ?? String(e);
                  } finally {
                    setBulkRunning(false);
                    bulkLockRef.current = false;
                    appendAudit({
                      id: crypto.randomUUID(),
                      user_id: user?.id ?? "",
                      user_email: user?.email ?? null,
                      month: `${bulkFrom}..${bulkTo}`,
                      kind: "bulk",
                      at: new Date().toISOString(),
                      ok,
                      status: summary
                        ? `attempted:${summary.attempted} sent:${summary.sent} failed:${summary.failed}`
                        : undefined,
                      error,
                    });
                    setAuditVersion((v) => v + 1);
                  }
                }}
                className="flex-1 py-2 rounded-lg gradient-primary text-primary-foreground text-sm font-semibold"
              >
                تأكيد وبدء
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="card-glass rounded-2xl p-4 mb-4">
        <div className="flex items-center gap-2 mb-3 text-sm font-semibold">
          <Filter className="w-4 h-4 text-primary" /> فلترة السجل
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">الحالة</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
            >
              <option value="all">الكل</option>
              <option value="sent">تم الإرسال</option>
              <option value="failed">فشل</option>
              <option value="skipped">تم التخطي</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">من تاريخ</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">إلى تاريخ</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">سبب الفشل</label>
            <input
              type="text"
              value={errorQuery}
              onChange={(e) => setErrorQuery(e.target.value)}
              placeholder="بحث في نص الخطأ..."
              className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between flex-wrap gap-2">
          <div className="text-xs text-muted-foreground">
            عرض {filtered.length} من {rows.length}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setStatusFilter("all");
                setErrorQuery("");
                setDateFrom("");
                setDateTo("");
              }}
              className="text-xs px-3 py-1.5 rounded-lg border border-border hover:bg-muted"
            >
              مسح الفلاتر
            </button>
            <button
              onClick={() => exportLogsCsv(filtered)}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg gradient-primary text-primary-foreground font-semibold disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" /> تصدير CSV
            </button>
            <button
              onClick={() => exportStagesCsv(filtered)}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-primary/60 text-primary font-semibold disabled:opacity-50 hover:bg-primary/10"
            >
              <Download className="w-3.5 h-3.5" /> مراحل CSV
            </button>
            <button
              onClick={() => exportStagesJson(filtered)}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-border font-semibold disabled:opacity-50 hover:bg-muted"
            >
              <Download className="w-3.5 h-3.5" /> مراحل JSON
            </button>
            <button
              onClick={() => exportStagesXlsx(filtered)}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-emerald-500/60 text-emerald-400 font-semibold disabled:opacity-50 hover:bg-emerald-500/10"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> مراحل XLSX
            </button>
          </div>
        </div>
      </div>


      <div className="card-glass rounded-2xl p-4 mb-4">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ScrollText className="w-4 h-4 text-primary" /> سجل عمليات إعادة المحاولة
            <span className="text-[11px] text-muted-foreground font-normal">
              ({audit.length})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportAuditCsv(audit)}
              disabled={audit.length === 0}
              className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-primary/60 text-primary font-semibold disabled:opacity-50 hover:bg-primary/10"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              onClick={() => exportAuditJson(audit)}
              disabled={audit.length === 0}
              className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-border font-semibold disabled:opacity-50 hover:bg-muted"
            >
              <Download className="w-3.5 h-3.5" /> JSON
            </button>
            {audit.length > 0 && (
              <button
                onClick={() => {
                  localStorage.removeItem(AUDIT_KEY);
                  setAuditVersion((v) => v + 1);
                }}
                className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-rose-500/40 text-rose-400 hover:bg-rose-500/10"
              >
                مسح السجل
              </button>
            )}
          </div>
        </div>
        {audit.length === 0 ? (
          <div className="text-xs text-muted-foreground py-2">
            لا توجد محاولات مسجّلة بعد.
          </div>
        ) : (
          <div className="max-h-60 overflow-auto -mx-1">
            <table className="w-full text-xs">
              <thead className="text-[11px] text-muted-foreground">
                <tr className="text-right">
                  <th className="px-2 py-1 font-normal">الوقت</th>
                  <th className="px-2 py-1 font-normal">الشهر</th>
                  <th className="px-2 py-1 font-normal">النوع</th>
                  <th className="px-2 py-1 font-normal">النتيجة</th>
                  <th className="px-2 py-1 font-normal">التفاصيل</th>
                </tr>
              </thead>
              <tbody>
                {audit.slice(0, 100).map((e) => (
                  <tr key={e.id} className="border-t border-border/40">
                    <td className="px-2 py-1 whitespace-nowrap">
                      {new Date(e.at).toLocaleString("ar-EG", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="px-2 py-1">{e.month}</td>
                    <td className="px-2 py-1">
                      {e.kind === "bulk" ? "جماعية" : "فردية"}
                    </td>
                    <td
                      className={`px-2 py-1 font-semibold ${
                        e.ok ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {e.ok ? "نجاح" : "فشل"}
                    </td>
                    <td className="px-2 py-1 text-muted-foreground truncate max-w-[240px]">
                      {e.error ?? e.status ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card-glass rounded-2xl overflow-hidden">

        <div className="p-5 border-b border-border/50 font-display font-bold flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" /> السجل الكامل
        </div>
        {isLoading ? (
          <div className="p-6 text-center text-sm text-muted-foreground">جاري التحميل...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            لا توجد نتائج مطابقة للفلاتر الحالية.
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {filtered.map((r) => (
              <div key={r.id} className="p-4 flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold">{r.month}</span>
                    {r.test_run && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/20 text-primary font-semibold">
                        تجريبي
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {new Date(r.created_at).toLocaleString("ar-EG", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </div>
                  {r.error && (
                    <div className="mt-2 text-xs text-rose-400 break-words">{r.error}</div>
                  )}
                  <div className="mt-2 flex items-center gap-3 flex-wrap">
                    {r.pdf_url && (
                      <a
                        href={r.pdf_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" /> تنزيل PDF
                      </a>
                    )}
                    {r.status === "failed" && (
                      <button
                        onClick={() => doRetry(r.month)}
                        disabled={retrying === r.month}
                        className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border border-primary/60 text-primary hover:bg-primary/10 disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${retrying === r.month ? "animate-spin" : ""}`}
                        />
                        {retrying === r.month ? "جاري المحاولة..." : "إعادة المحاولة"}
                      </button>
                    )}
                    <button
                      onClick={() =>
                        setExpanded((prev) => ({ ...prev, [r.id]: !prev[r.id] }))
                      }
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border border-border hover:bg-muted"
                    >
                      {expanded[r.id] ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                      {expanded[r.id] ? "إخفاء المراحل" : "عرض المراحل"}
                    </button>
                  </div>
                  {expanded[r.id] && (
                    <StagesPanel
                      row={r}
                      onRetry={doRetry}
                      retrying={retrying === r.month}
                    />
                  )}
                </div>
                <StatusPill status={r.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
