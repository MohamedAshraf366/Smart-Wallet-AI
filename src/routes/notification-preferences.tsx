import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bell, Save, Send, CheckCircle2, AlertTriangle, ListChecks } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useAuth } from "@/hooks/useAuth";
import {
  useNotificationPrefs,
  useUpdateNotificationPrefs,
  type NotificationPrefs,
} from "@/hooks/useNotificationPrefs";
import { checkEmailSetup, sendTestMonthlyReport } from "@/lib/email-admin.functions";

export const Route = createFileRoute("/notification-preferences")({
  head: () => ({
    meta: [
      { title: "تفضيلات الإشعارات — Smart Wallet Pro AI" },
      {
        name: "description",
        content: "تحكّم بتنبيهات الميزانية والفواتير والاشتراكات والرصيد وقنوات ووقت الهدوء.",
      },
    ],
  }),
  component: NotificationPrefsPage,
});

function Toggle({
  checked,
  onChange,
  label,
  desc,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  desc?: string;
}) {
  return (
    <label className="flex items-start justify-between gap-4 py-3 cursor-pointer">
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold">{label}</div>
        {desc && <div className="text-xs text-muted-foreground mt-0.5">{desc}</div>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition ${
          checked ? "gradient-primary" : "bg-muted"
        }`}
      >
        <span
          className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition ${
            checked ? "right-0.5" : "right-[22px]"
          }`}
        />
      </button>
    </label>
  );
}

function NotificationPrefsPage() {
  const { user } = useAuth();
  const { data } = useNotificationPrefs();
  const update = useUpdateNotificationPrefs();
  const [form, setForm] = useState<Partial<NotificationPrefs>>({});
  const check = useServerFn(checkEmailSetup);
  const sendTest = useServerFn(sendTestMonthlyReport);
  const emailSetup = useQuery({
    queryKey: ["email_setup"],
    enabled: !!user,
    queryFn: () => check(),
    staleTime: 60_000,
  });
  const [testState, setTestState] = useState<
    | { kind: "idle" }
    | { kind: "sending" }
    | { kind: "done"; ok: boolean; message: string }
  >({ kind: "idle" });

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  if (!user) {
    return (
      <DashboardLayout title="تفضيلات الإشعارات">
        <div className="card-glass rounded-2xl p-8 text-center">
          <Bell className="w-8 h-8 mx-auto mb-3 text-primary" />
          <div className="font-display font-bold mb-2">سجّل الدخول لتخصيص تنبيهاتك</div>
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

  const set = <K extends keyof NotificationPrefs>(k: K, v: NotificationPrefs[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  return (
    <DashboardLayout
      title="تفضيلات الإشعارات"
      subtitle="اختر أنواع التنبيهات والقنوات ووقت الهدوء"
    >
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card-glass rounded-2xl p-5">
          <h2 className="font-display font-bold mb-2">أنواع التنبيهات</h2>
          <div className="divide-y divide-border/50">
            <Toggle
              checked={!!form.budget_alerts}
              onChange={(v) => set("budget_alerts", v)}
              label="تجاوز الميزانية"
              desc="تنبيه عند تجاوز حدود الإنفاق في فئة معينة."
            />
            <Toggle
              checked={!!form.invoice_alerts}
              onChange={(v) => set("invoice_alerts", v)}
              label="مواعيد الفواتير"
              desc="فواتير قريبة الاستحقاق أو متأخرة."
            />
            <Toggle
              checked={!!form.subscription_alerts}
              onChange={(v) => set("subscription_alerts", v)}
              label="الاشتراكات المتكررة"
              desc="قبل تجديد اشتراك بيوم أو يومين."
            />
            <Toggle
              checked={!!form.low_balance_alerts}
              onChange={(v) => set("low_balance_alerts", v)}
              label="انخفاض الرصيد"
              desc="عندما ينخفض رصيد محفظتك عن الحد الآمن."
            />
          </div>
        </div>

        <div className="card-glass rounded-2xl p-5">
          <h2 className="font-display font-bold mb-2">القنوات</h2>
          <div className="divide-y divide-border/50 mb-5">
            <Toggle
              checked={!!form.channel_email}
              onChange={(v) => set("channel_email", v)}
              label="البريد الإلكتروني"
              desc={user.email ?? undefined}
            />
            <Toggle
              checked={!!form.channel_inapp}
              onChange={(v) => set("channel_inapp", v)}
              label="داخل التطبيق"
              desc="ظهورها في صفحة الإشعارات."
            />
          </div>

          <h2 className="font-display font-bold mb-2">وقت الهدوء</h2>
          <p className="text-xs text-muted-foreground mb-3">
            لن تصلك تنبيهات ضمن هذه الفترة.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">من</label>
              <input
                type="time"
                value={form.quiet_hours_start ?? ""}
                onChange={(e) => set("quiet_hours_start", e.target.value || null)}
                className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">إلى</label>
              <input
                type="time"
                value={form.quiet_hours_end ?? ""}
                onChange={(e) => set("quiet_hours_end", e.target.value || null)}
                className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card-glass rounded-2xl p-5 mt-6">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <h2 className="font-display font-bold">التقرير الشهري بالبريد</h2>
            <p className="text-xs text-muted-foreground mt-1">
              يُرسل إلى بريدك في بداية كل شهر عن الشهر المنقضي.
            </p>
          </div>
          <Link
            to="/monthly-report-status"
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline whitespace-nowrap"
          >
            <ListChecks className="w-3.5 h-3.5" /> سجل التشغيل
          </Link>
        </div>

        {emailSetup.isLoading ? (
          <div className="text-xs text-muted-foreground mb-3">
            جاري التحقق من إعداد نطاق البريد...
          </div>
        ) : emailSetup.data?.ok ? (
          <div className="mb-3 flex items-start gap-2 text-xs bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-lg p-3">
            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-none" />
            <div>
              نطاق الإرسال مضبوط وجاهز.
              {emailSetup.data.detail && (
                <span className="opacity-80"> ({emailSetup.data.detail})</span>
              )}
            </div>
          </div>
        ) : (
          <div className="mb-3 flex items-start gap-2 text-xs bg-amber-500/10 border border-amber-500/30 text-amber-300 rounded-lg p-3">
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-none" />
            <div>
              <div className="font-semibold mb-0.5">نطاق الإرسال غير جاهز</div>
              <div>
                {emailSetup.data?.detail ??
                  "تعذر التحقق من إعداد البريد. راجع إعدادات نطاق الإرسال في Lovable Cloud."}
              </div>
            </div>
          </div>
        )}

        <div className="divide-y divide-border/50">
          <Toggle
            checked={!!form.monthly_report_email}
            onChange={(v) => set("monthly_report_email", v)}
            label="إرسال تقرير PDF شهري تلقائياً"
            desc="سيبدأ الإرسال في أول يوم من الشهر التالي."
          />
        </div>

        <div className="mt-4 pt-4 border-t border-border/50 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground">
            جرّب الإرسال الآن للتحقق من الإعدادات وبريدك.
          </div>
          <button
            onClick={async () => {
              setTestState({ kind: "sending" });
              try {
                const res = await sendTest();
                if (res.ok) {
                  setTestState({
                    kind: "done",
                    ok: true,
                    message: "تم الإرسال — راجع بريدك خلال دقائق.",
                  });
                } else {
                  setTestState({
                    kind: "done",
                    ok: false,
                    message: res.error ?? "تعذر الإرسال.",
                  });
                }
              } catch (e: any) {
                setTestState({
                  kind: "done",
                  ok: false,
                  message: e?.message ?? "تعذر الإرسال.",
                });
              }
            }}
            disabled={testState.kind === "sending"}
            className="inline-flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-full border border-primary/60 text-primary hover:bg-primary/10 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {testState.kind === "sending" ? "جاري الإرسال..." : "إرسال تقرير تجريبي الآن"}
          </button>
        </div>
        {testState.kind === "done" && (
          <div
            className={`mt-3 text-xs rounded-lg p-3 border ${
              testState.ok
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-rose-500/10 border-rose-500/30 text-rose-300"
            }`}
          >
            {testState.message}
          </div>
        )}
      </div>

      <div className="card-glass rounded-2xl p-5 mt-6">
        <h2 className="font-display font-bold mb-1">مراجعة الإيصالات (OCR)</h2>
        <p className="text-xs text-muted-foreground mb-4">
          حدّد الحد الأدنى لدرجة الثقة. إذا جاءت قراءة الإيصال أقل من هذا الحد، ستظهر
          رسالة مراجعة تنبّهك لتصحيح الحقول قبل إنشاء المعاملة.
        </p>
        <div className="flex items-center justify-between mb-2 text-sm">
          <span className="text-muted-foreground">الحد الأدنى للثقة</span>
          <span className="font-display font-bold text-primary">
            {form.ocr_confidence_threshold ?? 70}%
          </span>
        </div>
        <input
          type="range"
          min={30}
          max={95}
          step={5}
          value={form.ocr_confidence_threshold ?? 70}
          onChange={(e) =>
            set("ocr_confidence_threshold", Number(e.target.value))
          }
          className="w-full accent-primary"
        />
        <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
          <span>30% — مراجعة نادرة</span>
          <span>95% — مراجعة صارمة</span>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-end gap-3">
        {update.isSuccess && (
          <span className="text-xs text-emerald-400">تم الحفظ ✓</span>
        )}
        <button
          disabled={update.isPending}
          onClick={() => update.mutate(form)}
          className="flex items-center gap-2 gradient-primary text-primary-foreground text-sm font-semibold px-5 py-2.5 rounded-full shadow-glow disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {update.isPending ? "جاري الحفظ..." : "حفظ التفضيلات"}
        </button>
      </div>
    </DashboardLayout>
  );
}
