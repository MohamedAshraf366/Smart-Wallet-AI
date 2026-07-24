import { motion } from "motion/react";
import { TrendingUp, TrendingDown, Wallet as WalletIcon, PiggyBank } from "lucide-react";
import { totalBalance } from "@/lib/mock-data";

const stats = [
  {
    label: "الرصيد الإجمالي",
    value: totalBalance,
    change: "+12.4%",
    positive: true,
    icon: WalletIcon,
    accent: "gradient-primary",
  },
  {
    label: "الدخل الشهري",
    value: 15200,
    change: "+8.1%",
    positive: true,
    icon: TrendingUp,
    accent: "bg-success/20 text-success",
  },
  {
    label: "المصروفات",
    value: 9600,
    change: "-3.2%",
    positive: true,
    icon: TrendingDown,
    accent: "bg-accent-pink/20 text-accent-pink",
  },
  {
    label: "المدخرات",
    value: 15200,
    change: "+22%",
    positive: true,
    icon: PiggyBank,
    accent: "bg-primary/20 text-primary-glow",
  },
];

const fmt = (n: number) => new Intl.NumberFormat("ar-EG").format(n);

export function StatsGrid() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {stats.map((s, i) => {
        const Icon = s.icon;
        return (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="card-glass rounded-2xl p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs text-muted-foreground">{s.label}</span>
              <div className={`w-9 h-9 rounded-xl grid place-items-center ${s.accent}`}>
                <Icon className="w-4 h-4 text-primary-foreground" />
              </div>
            </div>
            <div className="text-2xl font-display font-bold mb-1">
              {fmt(s.value)} <span className="text-xs text-muted-foreground font-normal">ج.م</span>
            </div>
            <div className={`text-xs ${s.positive ? "text-success" : "text-destructive"}`}>
              {s.change} هذا الشهر
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
