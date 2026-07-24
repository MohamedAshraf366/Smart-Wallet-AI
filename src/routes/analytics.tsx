import { createFileRoute } from "@tanstack/react-router";
import { FileDown, FileSpreadsheet } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { CashflowChart, CategoryPie } from "@/components/dashboard/Charts";
import { monthlyTrend, categoryBreakdown } from "@/lib/mock-data";
import { useAuth } from "@/hooks/useAuth";
import { useTransactions } from "@/hooks/useTransactions";
import { useWallets } from "@/hooks/useWallets";
import { generateMonthlyReportPdf } from "@/lib/monthly-report-pdf";
import { generateMonthlyReportCsv } from "@/lib/csv-export";
import { downloadBlob } from "@/lib/invoice-pdf";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "التحليلات — Smart Wallet Pro AI" },
      { name: "description", content: "تحليلات متقدمة وتوقعات ذكية لنشاطك المالي." },
    ],
  }),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const { user } = useAuth();
  const { data: txs = [] } = useTransactions();
  const { data: wallets = [] } = useWallets();
  const totalIncome = monthlyTrend.reduce((s, m) => s + m.income, 0);
  const totalExpense = monthlyTrend.reduce((s, m) => s + m.expense, 0);
  const avgSavings = Math.round((totalIncome - totalExpense) / monthlyTrend.length);

  const monthLabel = new Date().toLocaleDateString("en-CA").slice(0, 7);

  const exportPdf = () => {
    const blob = generateMonthlyReportPdf({
      transactions: txs,
      wallets,
      month: new Date(),
      userName: user?.email ?? undefined,
    });
    downloadBlob(blob, `SmartWallet-Report-${monthLabel}.pdf`);
  };

  const exportCsv = () => {
    const blob = generateMonthlyReportCsv({ transactions: txs, month: new Date() });
    downloadBlob(blob, `SmartWallet-Report-${monthLabel}.csv`);
  };

  return (
    <DashboardLayout
      title="التحليلات"
      subtitle="نظرة عميقة على أنماط الصرف والدخل"
      actions={
        user ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={exportCsv}
              className="flex items-center gap-2 border border-border bg-background/40 text-sm font-semibold px-4 py-2.5 rounded-full hover:border-primary"
            >
              <FileSpreadsheet className="w-4 h-4" /> تصدير CSV
            </button>
            <button
              onClick={exportPdf}
              className="flex items-center gap-2 gradient-primary text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-full shadow-glow"
            >
              <FileDown className="w-4 h-4" /> تصدير PDF
            </button>
          </div>
        ) : null
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {[
          { label: "متوسط الدخل الشهري", value: Math.round(totalIncome / monthlyTrend.length), tone: "emerald" },
          { label: "متوسط الصرف الشهري", value: Math.round(totalExpense / monthlyTrend.length), tone: "rose" },
          { label: "متوسط الادخار", value: avgSavings, tone: "gradient" },
        ].map((s) => (
          <div key={s.label} className="card-glass rounded-2xl p-5">
            <div className="text-xs text-muted-foreground mb-1">{s.label}</div>
            <div
              className={`text-2xl font-display font-bold ${
                s.tone === "emerald"
                  ? "text-emerald-400"
                  : s.tone === "rose"
                  ? "text-rose-400"
                  : "gradient-text"
              }`}
            >
              {s.value.toLocaleString("ar-EG")} ج.م
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        <div className="xl:col-span-2">
          <CashflowChart />
        </div>
        <CategoryPie />
      </div>

      <div className="card-glass rounded-2xl p-6">
        <h2 className="font-display font-bold mb-4">توزيع الصرف بالتفصيل</h2>
        <div className="space-y-4">
          {categoryBreakdown.map((c) => {
            const total = categoryBreakdown.reduce((s, x) => s + x.value, 0);
            const pct = Math.round((c.value / total) * 100);
            return (
              <div key={c.name}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: c.color }} />
                    {c.name}
                  </span>
                  <span className="text-muted-foreground">
                    {c.value.toLocaleString("ar-EG")} ج.م · {pct}%
                  </span>
                </div>
                <div className="h-2 bg-background/60 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, background: c.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
}
