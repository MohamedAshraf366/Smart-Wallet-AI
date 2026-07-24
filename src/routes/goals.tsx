import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Target, Trash2, X } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useAuth } from "@/hooks/useAuth";
import { useGoals, useCreateGoal, useUpdateGoal, useDeleteGoal } from "@/hooks/useGoals";
import { savingsGoals } from "@/lib/mock-data";

export const Route = createFileRoute("/goals")({
  head: () => ({
    meta: [
      { title: "الأهداف — Smart Wallet Pro AI" },
      { name: "description", content: "خطط لأهدافك المالية وتابع تقدمك بذكاء." },
    ],
  }),
  component: GoalsPage,
});

function GoalsPage() {
  const { user } = useAuth();
  const { data, isLoading } = useGoals();
  const create = useCreateGoal();
  const update = useUpdateGoal();
  const del = useDeleteGoal();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [current, setCurrent] = useState("0");
  const [icon, setIcon] = useState("🎯");

  const isAuth = !!user;
  const list: any[] = isAuth
    ? data ?? []
    : savingsGoals.map((g) => ({
        id: g.id, title: g.title, target_amount: g.target, current_amount: g.current, icon: g.emoji,
      }));

  return (
    <DashboardLayout
      title="أهداف الادخار"
      subtitle={isAuth ? "حدد أهدافك واتركنا نساعدك تصل لها" : "معاينة — سجّل الدخول لحفظ أهدافك"}
      actions={
        isAuth ? (
          <button
            onClick={() => setOpen(true)}
            className="flex items-center gap-2 gradient-primary text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-full shadow-glow"
          >
            <Plus className="w-4 h-4" /> هدف جديد
          </button>
        ) : (
          <Link to="/auth" className="flex items-center gap-2 gradient-primary text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-full shadow-glow">
            سجّل الدخول
          </Link>
        )
      }
    >
      {isAuth && isLoading && (
        <div className="text-center py-10 text-muted-foreground text-sm">جاري التحميل...</div>
      )}
      {isAuth && !isLoading && list.length === 0 && (
        <div className="card-glass rounded-2xl p-10 text-center">
          <Target className="w-8 h-8 mx-auto mb-3 text-primary" />
          <div className="font-display font-bold mb-2">لا توجد أهداف بعد</div>
          <p className="text-sm text-muted-foreground mb-4">حدد هدفك الأول وابدأ في تتبع تقدمك.</p>
          <button
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 gradient-primary text-primary-foreground text-sm font-semibold px-5 py-2 rounded-full shadow-glow"
          >
            <Plus className="w-4 h-4" /> إضافة هدف
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {list.map((g) => {
          const pct = Math.min(100, Math.round((g.current_amount / g.target_amount) * 100));
          const remaining = Math.max(0, g.target_amount - g.current_amount);
          return (
            <div key={g.id} className="card-glass rounded-2xl p-6 group">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/30 to-accent-pink/30 grid place-items-center text-2xl">
                  {g.icon ?? "🎯"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-display font-bold truncate">{g.title}</div>
                  <div className="text-xs text-muted-foreground">
                    الهدف {Number(g.target_amount).toLocaleString("ar-EG")} ج.م
                  </div>
                </div>
                {isAuth && (
                  <button
                    onClick={() => { if (confirm(`حذف "${g.title}"؟`)) del.mutate(g.id); }}
                    className="opacity-0 group-hover:opacity-100 transition p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="mb-2 flex justify-between text-xs text-muted-foreground">
                <span>{Number(g.current_amount).toLocaleString("ar-EG")} ج.م</span>
                <span>{pct}%</span>
              </div>
              <div className="h-2.5 bg-background/60 rounded-full overflow-hidden mb-4">
                <div className="h-full gradient-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5" /> يتبقى {remaining.toLocaleString("ar-EG")} ج.م
                </span>
                {isAuth && (
                  <button
                    onClick={() => {
                      const add = prompt(`إضافة مبلغ لهدف "${g.title}":`);
                      if (add && !isNaN(Number(add))) {
                        update.mutate({ id: g.id, current_amount: Number(g.current_amount) + Number(add) });
                      }
                    }}
                    className="text-primary hover:underline text-[11px]"
                  >
                    + إيداع
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur p-4">
          <div className="card-glass rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display font-bold text-lg">هدف جديد</h3>
              <button onClick={() => setOpen(false)} className="w-8 h-8 grid place-items-center rounded-lg hover:bg-muted">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await create.mutateAsync({
                  title,
                  target_amount: Number(target),
                  current_amount: Number(current),
                  icon,
                });
                setOpen(false); setTitle(""); setTarget(""); setCurrent("0"); setIcon("🎯");
              }}
              className="space-y-4"
            >
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">عنوان الهدف</label>
                <input required value={title} onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: شراء سيارة"
                  className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">الأيقونة</label>
                  <input value={icon} onChange={(e) => setIcon(e.target.value)}
                    className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary text-center" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">الحالي</label>
                  <input type="number" value={current} onChange={(e) => setCurrent(e.target.value)}
                    className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">المستهدف</label>
                  <input required type="number" value={target} onChange={(e) => setTarget(e.target.value)}
                    className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary" />
                </div>
              </div>
              <button type="submit" disabled={create.isPending}
                className="w-full py-2.5 rounded-lg gradient-primary text-primary-foreground font-semibold text-sm shadow-glow disabled:opacity-50">
                {create.isPending ? "جاري الحفظ..." : "إنشاء الهدف"}
              </button>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
