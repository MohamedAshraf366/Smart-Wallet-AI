import type { Transaction } from "@/hooks/useTransactions";

/**
 * Excel-friendly CSV with:
 *  - UTF-8 BOM (for Arabic)
 *  - `sep=;` hint (so Excel uses `;` even in locales that expect `,`)
 *  - `;` delimiter (avoids conflicts with Arabic number formatting)
 *  - Arabic-formatted dates (ar-EG) and EGP-formatted amounts
 */
function esc(v: unknown): string {
  const s = v == null ? "" : String(v);
  if (/[";\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

const dateFmt = new Intl.DateTimeFormat("ar-EG", {
  year: "numeric",
  month: "long",
  day: "2-digit",
});
const moneyFmt = new Intl.NumberFormat("ar-EG", {
  style: "currency",
  currency: "EGP",
  maximumFractionDigits: 2,
});
const numFmt = new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 2 });

const typeLabel: Record<string, string> = {
  income: "دخل",
  expense: "مصروف",
  transfer: "تحويل",
};

export function generateMonthlyReportCsv(opts: {
  transactions: Transaction[];
  month?: Date;
}): Blob {
  const month = opts.month ?? new Date();
  const start = new Date(month.getFullYear(), month.getMonth(), 1);
  const end = new Date(month.getFullYear(), month.getMonth() + 1, 1);
  const txs = (opts.transactions ?? []).filter((t) => {
    const d = new Date(t.occurred_at);
    return d >= start && d < end;
  });

  const income = txs.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const expense = txs.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);

  const byCat: Record<string, number> = {};
  for (const t of txs) {
    if (t.type !== "expense") continue;
    const c = t.category ?? "غير مصنّف";
    byCat[c] = (byCat[c] ?? 0) + Number(t.amount);
  }

  const monthLabel = new Intl.DateTimeFormat("ar-EG", { month: "long", year: "numeric" }).format(
    start,
  );

  const lines: string[] = [];
  // Excel delimiter hint — must be the very first line
  lines.push("sep=;");
  lines.push("Smart Wallet Pro AI — التقرير الشهري");
  lines.push(`الشهر;${esc(monthLabel)}`);
  lines.push("");
  lines.push("الملخص");
  lines.push("البند;القيمة");
  lines.push(`إجمالي الدخل;${esc(moneyFmt.format(income))}`);
  lines.push(`إجمالي المصروفات;${esc(moneyFmt.format(expense))}`);
  lines.push(`صافي التوفير;${esc(moneyFmt.format(income - expense))}`);
  lines.push(`عدد المعاملات;${esc(numFmt.format(txs.length))}`);
  lines.push("");
  lines.push("المصروفات حسب الفئة");
  lines.push("الفئة;المبلغ");
  for (const [k, v] of Object.entries(byCat).sort((a, b) => b[1] - a[1])) {
    lines.push(`${esc(k)};${esc(moneyFmt.format(v))}`);
  }
  lines.push("");
  lines.push("المعاملات");
  lines.push("التاريخ;النوع;العنوان;الفئة;المبلغ;ملاحظة");
  for (const t of [...txs].sort((a, b) => +new Date(b.occurred_at) - +new Date(a.occurred_at))) {
    lines.push(
      [
        esc(dateFmt.format(new Date(t.occurred_at))),
        esc(typeLabel[t.type] ?? t.type),
        esc(t.title),
        esc(t.category ?? ""),
        esc(moneyFmt.format(Number(t.amount))),
        esc((t as any).note ?? ""),
      ].join(";"),
    );
  }

  // BOM + CRLF for maximum Excel compatibility
  return new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
}
