import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Wallet as WalletIcon, TrendingUp, Trash2 } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { AddWalletDialog } from "@/components/dashboard/AddWalletDialog";
import { useWallets, useDeleteWallet } from "@/hooks/useWallets";
import { useAuth } from "@/hooks/useAuth";
import { wallets as mockWallets, totalBalance as mockTotal } from "@/lib/mock-data";

export const Route = createFileRoute("/wallets")({
  head: () => ({
    meta: [
      { title: "المحافظ — Smart Wallet Pro AI" },
      { name: "description", content: "أدر جميع محافظك النقدية والبنكية والرقمية في مكان واحد." },
    ],
  }),
  component: WalletsPage,
});

function WalletsPage() {
  const { user, loading } = useAuth();
  const { data, isLoading } = useWallets();
  const del = useDeleteWallet();
  const [open, setOpen] = useState(false);

  const isAuth = !!user;
  const list = isAuth ? data ?? [] : mockWallets;
  const total = isAuth
    ? list.reduce((s, w) => s + Number(w.balance), 0)
    : mockTotal;

  return (
    <DashboardLayout
      title="محافظي"
      subtitle={isAuth ? "جميع مصادر أموالك في مكان واحد" : "معاينة — سجّل الدخول لحفظ بياناتك"}
      actions={
        isAuth ? (
          <button
            onClick={() => setOpen(true)}
            className="flex items-center gap-2 gradient-primary text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-full shadow-glow"
          >
            <Plus className="w-4 h-4" /> محفظة جديدة
          </button>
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
      <div className="card-glass rounded-2xl p-6 mb-6">
        <div className="text-xs text-muted-foreground mb-2">إجمالي الرصيد عبر كل المحافظ</div>
        <div className="text-4xl font-display font-bold gradient-text">
          {total.toLocaleString("ar-EG")} ج.م
        </div>
      </div>

      {isAuth && (isLoading || loading) && (
        <div className="text-center py-10 text-muted-foreground text-sm">جاري التحميل...</div>
      )}

      {isAuth && !isLoading && list.length === 0 && (
        <div className="card-glass rounded-2xl p-10 text-center">
          <div className="text-lg font-display font-bold mb-2">لا توجد محافظ بعد</div>
          <p className="text-sm text-muted-foreground mb-5">أنشئ محفظتك الأولى لبدء تتبع أموالك.</p>
          <button
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 gradient-primary text-primary-foreground text-sm font-semibold px-5 py-2.5 rounded-full shadow-glow"
          >
            <Plus className="w-4 h-4" /> إضافة محفظة
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {list.map((w: any) => (
          <div
            key={w.id}
            className={`group relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br ${w.color} shadow-glow`}
          >
            <div className="flex items-center justify-between mb-8">
              <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur grid place-items-center">
                <WalletIcon className="w-5 h-5 text-white" />
              </div>
              <span className="text-[10px] uppercase tracking-wider text-white/80 font-semibold">
                {w.type}
              </span>
            </div>
            <div className="text-sm text-white/80 mb-1">{w.name}</div>
            <div className="text-2xl font-display font-bold text-white mb-3">
              {Number(w.balance).toLocaleString("ar-EG")} {w.currency}
            </div>
            <div className="flex items-center justify-between text-xs text-white/90">
              <span className="flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" /> نشطة
              </span>
              {isAuth && (
                <button
                  onClick={() => {
                    if (confirm(`حذف "${w.name}"؟`)) del.mutate(w.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 transition p-1.5 rounded-lg bg-white/20 hover:bg-white/30"
                  title="حذف"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <AddWalletDialog open={open} onClose={() => setOpen(false)} />
    </DashboardLayout>
  );
}
