import { transactions } from "@/lib/mock-data";

const fmt = (n: number) => new Intl.NumberFormat("ar-EG").format(n);
const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("ar-EG", { day: "numeric", month: "short" });

export function TransactionsList() {
  return (
    <div className="card-glass rounded-2xl p-5 h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-display font-bold">أحدث المعاملات</h2>
        <button className="text-xs text-primary-glow hover:underline">عرض الكل</button>
      </div>
      <ul className="flex flex-col divide-y divide-border">
        {transactions.map((t) => (
          <li key={t.id} className="flex items-center gap-3 py-3">
            <div className="w-11 h-11 rounded-xl bg-muted grid place-items-center text-lg shrink-0">
              {t.icon}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{t.title}</div>
              <div className="text-xs text-muted-foreground">
                {t.category} · {formatDate(t.date)}
              </div>
            </div>
            <div
              className={`text-sm font-semibold shrink-0 ${
                t.type === "income" ? "text-success" : "text-accent-pink"
              }`}
            >
              {t.type === "income" ? "+" : "-"}
              {fmt(t.amount)} ج.م
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
