import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, AlertTriangle, CheckCircle2, Sparkles, TrendingDown } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useAuth } from "@/hooks/useAuth";
import { useTransactions } from "@/hooks/useTransactions";
import { useWallets } from "@/hooks/useWallets";
import { useInvoices } from "@/hooks/useInvoices";
import { useGoals } from "@/hooks/useGoals";
import { buildSmartAlerts, type Alert } from "@/lib/smart-alerts";

export const Route = createFileRoute("/notifications")({
  head: () => ({
    meta: [
      { title: "الإشعارات الذكية — Smart Wallet Pro AI" },
      { name: "description", content: "تنبيهات ذكية عن الميزانية، الفواتير، الرصيد، والأهداف." },
    ],
  }),
  component: NotificationsPage,
});

const toneStyle: Record<Alert["tone"], { cls: string; Icon: typeof Bell }> = {
  warning: { cls: "text-amber-400 bg-amber-500/15", Icon: AlertTriangle },
  danger: { cls: "text-rose-400 bg-rose-500/15", Icon: TrendingDown },
  info: { cls: "text-primary bg-primary/15", Icon: Sparkles },
  success: { cls: "text-emerald-400 bg-emerald-500/15", Icon: CheckCircle2 },
};

function NotificationsPage() {
  const { user } = useAuth();
  const { data: txs = [] } = useTransactions();
  const { data: wallets = [] } = useWallets();
  const { data: invoices = [] } = useInvoices();
  const { data: goals = [] } = useGoals();

  const alerts = user
    ? buildSmartAlerts({ transactions: txs, wallets, invoices, goals })
    : [];

  return (
    <DashboardLayout
      title="الإشعارات الذكية"
      subtitle={user ? "تنبيهات مبنية على بياناتك الفعلية" : "سجّل الدخول لتفعيل التنبيهات المخصصة"}
    >
      {!user && (
        <div className="card-glass rounded-2xl p-8 text-center">
          <Bell className="w-8 h-8 mx-auto mb-3 text-primary" />
          <div className="font-display font-bold mb-2">التنبيهات الذكية</div>
          <p className="text-sm text-muted-foreground mb-4">
            نراقب ميزانيتك، فواتيرك، ورصيدك ونخبرك فور اكتشاف شيء مهم.
          </p>
          <Link to="/auth" className="inline-block gradient-primary text-primary-foreground text-sm font-semibold px-5 py-2 rounded-full shadow-glow">
            تسجيل الدخول
          </Link>
        </div>
      )}

      {user && alerts.length === 0 && (
        <div className="card-glass rounded-2xl p-10 text-center">
          <CheckCircle2 className="w-8 h-8 mx-auto mb-3 text-emerald-400" />
          <div className="font-display font-bold mb-1">كل شيء على ما يرام</div>
          <p className="text-sm text-muted-foreground">لا توجد تنبيهات تحتاج انتباهك حالياً.</p>
        </div>
      )}

      {user && alerts.length > 0 && (
        <div className="card-glass rounded-2xl p-2">
          <ul className="divide-y divide-border/50">
            {alerts.map((n) => {
              const { cls, Icon } = toneStyle[n.tone];
              return (
                <li key={n.id} className="flex items-start gap-4 p-4">
                  <div className={`w-10 h-10 rounded-xl grid place-items-center ${cls}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm mb-0.5">{n.title}</div>
                    <div className="text-xs text-muted-foreground leading-relaxed">{n.body}</div>
                  </div>
                  <div className="text-[11px] text-muted-foreground whitespace-nowrap">{n.time}</div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </DashboardLayout>
  );
}
