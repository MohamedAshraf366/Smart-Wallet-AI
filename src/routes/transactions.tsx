import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Search, ArrowUpRight, ArrowDownLeft, Trash2, ScanLine } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { AddTransactionDialog } from "@/components/dashboard/AddTransactionDialog";
import { ScanReceiptDialog } from "@/components/dashboard/ScanReceiptDialog";
import { useTransactions, useDeleteTransaction } from "@/hooks/useTransactions";
import { useAuth } from "@/hooks/useAuth";
import { transactions as mockTx } from "@/lib/mock-data";

export const Route = createFileRoute("/transactions")({
  head: () => ({
    meta: [
      { title: "المعاملات — Smart Wallet Pro AI" },
      { name: "description", content: "سجل كامل بالمعاملات مع بحث وفلاتر ذكية." },
    ],
  }),
  component: TransactionsPage,
});

const filters = ["الكل", "دخل", "مصروف"] as const;

function TransactionsPage() {
  const { user } = useAuth();
  const { data, isLoading } = useTransactions();
  const del = useDeleteTransaction();
  const [q, setQ] = useState("");
  const [f, setF] = useState<(typeof filters)[number]>("الكل");
  const [open, setOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);

  const isAuth = !!user;
  const source: any[] = isAuth
    ? (data ?? []).map((t) => ({
        ...t,
        date: new Date(t.occurred_at).toLocaleDateString("ar-EG", { day: "numeric", month: "short" }),
        icon: t.icon ?? (t.type === "income" ? "💰" : "💸"),
        category: t.category ?? "غير مصنف",
      }))
    : mockTx;

  const filtered = source.filter((t) => {
    if (f === "دخل" && t.type !== "income") return false;
    if (f === "مصروف" && t.type !== "expense") return false;
    if (q && !t.title.includes(q) && !(t.category ?? "").includes(q)) return false;
    return true;
  });

  const income = filtered.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const expense = filtered.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);

  return (
    <DashboardLayout
      title="المعاملات"
      subtitle={isAuth ? "كل حركة مالية موثقة ومصنفة" : "معاينة — سجّل الدخول لتسجيل معاملاتك"}
      actions={
        isAuth ? (
          <div className="flex gap-2">
            <button
              onClick={() => setScanOpen(true)}
              className="flex items-center gap-2 bg-background/60 border border-border text-sm font-semibold px-4 py-2.5 rounded-full hover:border-primary transition"
            >
              <ScanLine className="w-4 h-4 text-primary" /> مسح إيصال
            </button>
            <button
              onClick={() => setOpen(true)}
              className="flex items-center gap-2 gradient-primary text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-full shadow-glow"
            >
              <Plus className="w-4 h-4" /> إضافة معاملة
            </button>
          </div>
        ) : (
          <Link
            to="/auth"
            className="flex items-center gap-2 gradient-primary text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-full shadow-glow"
          >
            سجّل الدخول
          </Link>
        )
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="card-glass rounded-2xl p-5">
          <div className="text-xs text-muted-foreground mb-1">إجمالي الدخل</div>
          <div className="text-xl font-display font-bold text-emerald-400">
            +{income.toLocaleString("ar-EG")} ج.م
          </div>
        </div>
        <div className="card-glass rounded-2xl p-5">
          <div className="text-xs text-muted-foreground mb-1">إجمالي المصروف</div>
          <div className="text-xl font-display font-bold text-rose-400">
            -{expense.toLocaleString("ar-EG")} ج.م
          </div>
        </div>
        <div className="card-glass rounded-2xl p-5">
          <div className="text-xs text-muted-foreground mb-1">الصافي</div>
          <div className="text-xl font-display font-bold gradient-text">
            {(income - expense).toLocaleString("ar-EG")} ج.م
          </div>
        </div>
      </div>

      <div className="card-glass rounded-2xl p-5">
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <div className="flex items-center gap-2 bg-background/40 border border-border rounded-full px-4 py-2 flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ابحث بالوصف أو الفئة..."
              className="bg-transparent outline-none text-sm flex-1 placeholder:text-muted-foreground"
            />
          </div>
          <div className="flex gap-2">
            {filters.map((x) => (
              <button
                key={x}
                onClick={() => setF(x)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition ${
                  f === x
                    ? "gradient-primary text-primary-foreground shadow-glow"
                    : "bg-background/40 border border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {x}
              </button>
            ))}
          </div>
        </div>

        {isAuth && isLoading && (
          <div className="text-center py-10 text-muted-foreground text-sm">جاري التحميل...</div>
        )}

        <ul className="divide-y divide-border/50">
          {filtered.map((t) => (
            <li key={t.id} className="group flex items-center gap-4 py-3">
              <div className="w-10 h-10 rounded-xl bg-background/60 border border-border grid place-items-center text-lg">
                {t.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm truncate">{t.title}</div>
                <div className="text-xs text-muted-foreground">
                  {t.category} · {t.date ?? new Date(t.occurred_at).toLocaleDateString("ar-EG")}
                </div>
              </div>
              <div
                className={`flex items-center gap-1 text-sm font-bold ${
                  t.type === "income" ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {t.type === "income" ? (
                  <ArrowDownLeft className="w-3.5 h-3.5" />
                ) : (
                  <ArrowUpRight className="w-3.5 h-3.5" />
                )}
                {t.type === "income" ? "+" : "-"}
                {Number(t.amount).toLocaleString("ar-EG")} ج.م
              </div>
              {isAuth && (
                <button
                  onClick={() => del.mutate(t.id)}
                  className="opacity-0 group-hover:opacity-100 transition p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400"
                  title="حذف"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </li>
          ))}
          {!isLoading && filtered.length === 0 && (
            <li className="py-10 text-center text-sm text-muted-foreground">
              لا توجد معاملات مطابقة.
            </li>
          )}
        </ul>
      </div>

      <AddTransactionDialog open={open} onClose={() => setOpen(false)} />
      <ScanReceiptDialog open={scanOpen} onClose={() => setScanOpen(false)} />
    </DashboardLayout>
  );
}
