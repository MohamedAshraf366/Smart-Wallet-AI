import { useState } from "react";
import { X } from "lucide-react";
import { useCreateWallet, type Wallet } from "@/hooks/useWallets";

const types: { value: Wallet["type"]; label: string; color: string }[] = [
  { value: "cash", label: "نقدي", color: "from-emerald-500 to-teal-600" },
  { value: "bank", label: "بنكي", color: "from-blue-500 to-indigo-600" },
  { value: "card", label: "بطاقة", color: "from-primary to-accent-pink" },
  { value: "crypto", label: "عملات رقمية", color: "from-amber-500 to-orange-600" },
  { value: "savings", label: "ادخار", color: "from-fuchsia-500 to-pink-600" },
  { value: "investment", label: "استثمار", color: "from-violet-500 to-purple-600" },
];

export function AddWalletDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const [type, setType] = useState<Wallet["type"]>("cash");
  const [balance, setBalance] = useState("0");
  const [currency, setCurrency] = useState("EGP");
  const create = useCreateWallet();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur p-4">
      <div className="card-glass rounded-2xl p-6 w-full max-w-md">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-display font-bold text-lg">محفظة جديدة</h3>
          <button onClick={onClose} className="w-8 h-8 grid place-items-center rounded-lg hover:bg-muted">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const color = types.find((t) => t.value === type)?.color ?? "from-primary to-accent-pink";
            await create.mutateAsync({ name, type, balance: Number(balance), currency, color });
            onClose();
            setName("");
            setBalance("0");
          }}
          className="space-y-4"
        >
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">اسم المحفظة</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: البنك الأهلي"
              className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-2 block">النوع</label>
            <div className="grid grid-cols-3 gap-2">
              {types.map((t) => (
                <button
                  type="button"
                  key={t.value}
                  onClick={() => setType(t.value)}
                  className={`text-xs py-2 rounded-lg border transition ${
                    type === t.value
                      ? "gradient-primary text-primary-foreground border-transparent shadow-glow"
                      : "bg-background/40 border-border text-muted-foreground"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">الرصيد</label>
              <input
                type="number"
                step="0.01"
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">العملة</label>
              <input
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>
          {create.error && (
            <div className="text-xs text-rose-400">{(create.error as Error).message}</div>
          )}
          <button
            type="submit"
            disabled={create.isPending}
            className="w-full py-2.5 rounded-lg gradient-primary text-primary-foreground font-semibold text-sm shadow-glow disabled:opacity-50"
          >
            {create.isPending ? "جاري الحفظ..." : "إنشاء المحفظة"}
          </button>
        </form>
      </div>
    </div>
  );
}
