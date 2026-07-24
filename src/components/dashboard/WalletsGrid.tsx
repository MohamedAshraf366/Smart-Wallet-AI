import { motion } from "motion/react";
import { wallets } from "@/lib/mock-data";
import { Plus, CreditCard, Banknote, Bitcoin, PiggyBank, TrendingUp, Landmark } from "lucide-react";

const iconMap = {
  cash: Banknote,
  bank: Landmark,
  card: CreditCard,
  crypto: Bitcoin,
  savings: PiggyBank,
  investment: TrendingUp,
} as const;

const fmt = (n: number) => new Intl.NumberFormat("ar-EG").format(Math.abs(n));

export function WalletsGrid() {
  return (
    <section className="mb-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-display font-bold">محافظي</h2>
        <button className="text-xs text-primary-glow hover:underline">عرض الكل</button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {wallets.map((w, i) => {
          const Icon = iconMap[w.type];
          const negative = w.balance < 0;
          return (
            <motion.div
              key={w.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              whileHover={{ y: -4 }}
              className={`relative overflow-hidden rounded-2xl p-5 bg-gradient-to-br ${w.color} shadow-card cursor-pointer`}
            >
              <div className="absolute -top-8 -left-8 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
              <div className="relative flex items-center justify-between mb-6">
                <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur grid place-items-center">
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <span className="text-[10px] uppercase tracking-widest text-white/70">{w.currency}</span>
              </div>
              <div className="relative">
                <div className="text-xs text-white/80 mb-1">{w.name}</div>
                <div className="text-2xl font-display font-bold text-white">
                  {negative && "-"}{fmt(w.balance)}
                </div>
              </div>
            </motion.div>
          );
        })}

        <button className="rounded-2xl border-2 border-dashed border-border p-5 flex flex-col items-center justify-center gap-2 text-muted-foreground hover:border-primary hover:text-primary-glow transition min-h-40">
          <Plus className="w-6 h-6" />
          <span className="text-sm">إضافة محفظة جديدة</span>
        </button>
      </div>
    </section>
  );
}
