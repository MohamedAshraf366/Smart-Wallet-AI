import type { Transaction } from "@/hooks/useTransactions";
import type { Wallet } from "@/hooks/useWallets";
import type { Invoice } from "@/hooks/useInvoices";
import type { Goal } from "@/hooks/useGoals";

export type Alert = {
  id: string;
  tone: "warning" | "danger" | "info" | "success";
  title: string;
  body: string;
  time: string;
};

export function buildSmartAlerts(opts: {
  transactions: Transaction[];
  wallets: Wallet[];
  invoices: Invoice[];
  goals: Goal[];
}): Alert[] {
  const alerts: Alert[] = [];
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  // 1. Low balance
  for (const w of opts.wallets) {
    if (w.balance < 500 && w.balance >= 0) {
      alerts.push({
        id: `low-${w.id}`,
        tone: "warning",
        title: `رصيد منخفض في ${w.name}`,
        body: `الرصيد الحالي ${w.balance.toLocaleString("ar-EG")} ${w.currency} — قد يحتاج تعبئة.`,
        time: "الآن",
      });
    } else if (w.balance < 0) {
      alerts.push({
        id: `neg-${w.id}`,
        tone: "danger",
        title: `${w.name} في السالب`,
        body: `الرصيد ${w.balance.toLocaleString("ar-EG")} ${w.currency} — يتطلب سداداً.`,
        time: "الآن",
      });
    }
  }

  // 2. Budget overrun — category expense > 3000 هذا الشهر
  const byCat: Record<string, number> = {};
  for (const t of opts.transactions) {
    if (t.type !== "expense") continue;
    if (new Date(t.occurred_at) < monthStart) continue;
    const c = t.category ?? "غير مصنف";
    byCat[c] = (byCat[c] ?? 0) + t.amount;
  }
  for (const [cat, sum] of Object.entries(byCat)) {
    if (sum > 3000) {
      alerts.push({
        id: `budget-${cat}`,
        tone: "warning",
        title: `تجاوز إنفاق فئة "${cat}"`,
        body: `أنفقت ${sum.toLocaleString("ar-EG")} ج.م هذا الشهر — تجاوزت الحد المقترح 3,000 ج.م.`,
        time: "هذا الشهر",
      });
    }
  }

  // 3. Invoice due soon or overdue
  for (const inv of opts.invoices) {
    if (!inv.due_date || inv.status === "paid" || inv.status === "cancelled") continue;
    const due = new Date(inv.due_date);
    const daysLeft = Math.ceil((due.getTime() - now.getTime()) / 86400000);
    if (daysLeft < 0) {
      alerts.push({
        id: `inv-over-${inv.id}`,
        tone: "danger",
        title: `فاتورة متأخرة ${inv.number}`,
        body: `مستحقة من ${Math.abs(daysLeft)} يوم — العميل ${inv.client_name}.`,
        time: inv.due_date,
      });
    } else if (daysLeft <= 7) {
      alerts.push({
        id: `inv-soon-${inv.id}`,
        tone: "info",
        title: `فاتورة تستحق قريباً`,
        body: `${inv.number} — ${inv.client_name} خلال ${daysLeft} يوم.`,
        time: inv.due_date,
      });
    }
  }

  // 4. Goal progress
  for (const g of opts.goals) {
    const pct = (g.current_amount / g.target_amount) * 100;
    if (pct >= 100) {
      alerts.push({
        id: `goal-${g.id}`,
        tone: "success",
        title: `اكتمل هدف "${g.title}" 🎉`,
        body: `وصلت للهدف ${g.target_amount.toLocaleString("ar-EG")} ج.م — تهانينا!`,
        time: "اليوم",
      });
    } else if (pct >= 80) {
      alerts.push({
        id: `goalnear-${g.id}`,
        tone: "info",
        title: `اقتربت من هدف "${g.title}"`,
        body: `أنجزت ${pct.toFixed(0)}% — يتبقى ${(g.target_amount - g.current_amount).toLocaleString("ar-EG")} ج.م.`,
        time: "الآن",
      });
    }
  }

  return alerts;
}
