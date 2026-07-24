import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { monthlyTrend, categoryBreakdown } from "@/lib/mock-data";

export function CashflowChart() {
  return (
    <div className="card-glass rounded-2xl p-5 h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-display font-bold">التدفق النقدي</h2>
          <p className="text-xs text-muted-foreground">آخر 6 أشهر</p>
        </div>
        <div className="flex gap-3 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-primary" /> الدخل
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-accent-pink" /> الصرف
          </span>
        </div>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={monthlyTrend}>
            <defs>
              <linearGradient id="gIncome" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="oklch(0.68 0.22 300)" stopOpacity={0.6} />
                <stop offset="100%" stopColor="oklch(0.68 0.22 300)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gExpense" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="oklch(0.72 0.24 350)" stopOpacity={0.6} />
                <stop offset="100%" stopColor="oklch(0.72 0.24 350)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="oklch(1 0 0 / 0.06)" />
            <XAxis dataKey="month" stroke="oklch(0.72 0.03 290)" fontSize={11} />
            <YAxis stroke="oklch(0.72 0.03 290)" fontSize={11} />
            <Tooltip
              contentStyle={{
                background: "oklch(0.18 0.05 285)",
                border: "1px solid oklch(1 0 0 / 0.08)",
                borderRadius: 12,
                fontSize: 12,
              }}
            />
            <Area type="monotone" dataKey="income" stroke="oklch(0.68 0.22 300)" strokeWidth={2} fill="url(#gIncome)" />
            <Area type="monotone" dataKey="expense" stroke="oklch(0.72 0.24 350)" strokeWidth={2} fill="url(#gExpense)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function CategoryPie() {
  const total = categoryBreakdown.reduce((s, c) => s + c.value, 0);
  return (
    <div className="card-glass rounded-2xl p-5 h-full">
      <div className="mb-4">
        <h2 className="text-lg font-display font-bold">توزيع المصروفات</h2>
        <p className="text-xs text-muted-foreground">حسب الفئة - يوليو</p>
      </div>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={categoryBreakdown}
              dataKey="value"
              nameKey="name"
              innerRadius={55}
              outerRadius={85}
              paddingAngle={3}
              stroke="none"
            >
              {categoryBreakdown.map((c) => (
                <Cell key={c.name} fill={c.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                background: "oklch(0.18 0.05 285)",
                border: "1px solid oklch(1 0 0 / 0.08)",
                borderRadius: 12,
                fontSize: 12,
              }}
            />
            <Legend
              verticalAlign="bottom"
              iconType="circle"
              wrapperStyle={{ fontSize: 11, color: "oklch(0.72 0.03 290)" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="text-center -mt-40 pointer-events-none">
        <div className="text-2xl font-display font-bold gradient-text">
          {new Intl.NumberFormat("ar-EG").format(total)}
        </div>
        <div className="text-[10px] text-muted-foreground">ج.م إجمالي</div>
      </div>
    </div>
  );
}
