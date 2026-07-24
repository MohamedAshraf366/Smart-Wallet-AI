import { useMemo, useState } from "react";
import { X, Wand2 } from "lucide-react";
import { useCreateTransaction, type Transaction } from "@/hooks/useTransactions";
import { useWallets } from "@/hooks/useWallets";
import { parseAmount } from "@/lib/amount-parser";

export function AddTransactionDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: wallets = [] } = useWallets();
  const [type, setType] = useState<Transaction["type"]>("expense");
  const [amount, setAmount] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [walletId, setWalletId] = useState<string>("");
  const create = useCreateTransaction();
  const parsed = useMemo(() => parseAmount(amount), [amount]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur p-4">
      <div className="card-glass rounded-2xl p-6 w-full max-w-md">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-display font-bold text-lg">معاملة جديدة</h3>
          <button onClick={onClose} className="w-8 h-8 grid place-items-center rounded-lg hover:bg-muted">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const p = parseAmount(amount);
            if (p.value == null) return;
            await create.mutateAsync({
              wallet_id: walletId || null,
              type,
              amount: p.value,
              title,
              category: category || undefined,
            });
            onClose();
            setAmount("");
            setTitle("");
            setCategory("");
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-2">
            {(["expense", "income"] as const).map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => setType(t)}
                className={`py-2 rounded-lg text-sm font-semibold transition ${
                  type === t
                    ? t === "income"
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                      : "bg-rose-500/20 text-rose-400 border border-rose-500/40"
                    : "bg-background/40 border border-border text-muted-foreground"
                }`}
              >
                {t === "income" ? "دخل" : "مصروف"}
              </button>
            ))}
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">الوصف</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: عشاء في مطعم"
              className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">المبلغ</label>
              <input
                required
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="مثال: 1,234.56 أو ١٬٢٣٤٫٥٦ ج.م"
                className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
              />
              {parsed.changed && parsed.corrected && (
                <button
                  type="button"
                  onClick={() => setAmount(parsed.corrected)}
                  className="mt-1 inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                  title={parsed.warning ?? ""}
                >
                  <Wand2 className="w-3 h-3" />
                  اقتراح: {parsed.corrected}
                  {parsed.warning ? ` — ${parsed.warning}` : ""}
                </button>
              )}
              {amount && parsed.value == null && (
                <div className="mt-1 text-[11px] text-rose-400">
                  {parsed.warning ?? "أدخل رقمًا صالحًا."}
                </div>
              )}
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">الفئة</label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="طعام، نقل..."
                className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">المحفظة</label>
            <select
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
            >
              <option value="">— بدون —</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({Number(w.balance).toLocaleString("ar-EG")} {w.currency})
                </option>
              ))}
            </select>
          </div>
          {create.error && (
            <div className="text-xs text-rose-400">{(create.error as Error).message}</div>
          )}
          <button
            type="submit"
            disabled={create.isPending}
            className="w-full py-2.5 rounded-lg gradient-primary text-primary-foreground font-semibold text-sm shadow-glow disabled:opacity-50"
          >
            {create.isPending ? "جاري الحفظ..." : "إضافة المعاملة"}
          </button>
        </form>
      </div>
    </div>
  );
}
