import { useRef, useState } from "react";
import { X, ScanLine, Upload, Loader2, AlertTriangle, Wand2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { scanReceipt, learnReceipt, type OcrReceipt } from "@/lib/ocr.functions";
import { logOcrReview } from "@/lib/ocr-review.functions";
import { useCreateTransaction } from "@/hooks/useTransactions";
import { useWallets } from "@/hooks/useWallets";
import { useNotificationPrefs } from "@/hooks/useNotificationPrefs";
import { parseAmount } from "@/lib/amount-parser";

type ReviewSnapshot = {
  merchant: string;
  date: string | null;
  amount: number;
  category: string;
};

export function ScanReceiptDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const scan = useServerFn(scanReceipt);
  const learn = useServerFn(learnReceipt);
  const logReview = useServerFn(logOcrReview);
  const create = useCreateTransaction();
  const { data: wallets = [] } = useWallets();
  const { data: prefs } = useNotificationPrefs();
  const threshold = (prefs?.ocr_confidence_threshold ?? 70) / 100;
  const fileRef = useRef<HTMLInputElement>(null);
  const originalRef = useRef<ReviewSnapshot | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "scanning" | "review" | "saving">("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OcrReceipt | null>(null);
  const [walletId, setWalletId] = useState<string>("");

  if (!open) return null;

  const reset = () => {
    setPreview(null);
    setResult(null);
    setError(null);
    setStatus("idle");
  };

  const readFile = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });

  const onFile = async (file: File) => {
    setError(null);
    setStatus("scanning");
    try {
      const dataUrl = await readFile(file);
      setPreview(dataUrl);
      const res = await scan({ data: { image_data_url: dataUrl } });
      if (!res.ok) {
        setError(res.error);
        setStatus("idle");
        return;
      }
      // Auto-clean amount from OCR (Arabic digits, currency, thousands sep)
      const parsedAmount = parseAmount(String(res.receipt.amount));
      const cleaned: OcrReceipt = {
        ...res.receipt,
        amount: parsedAmount.value ?? res.receipt.amount,
      };
      originalRef.current = {
        merchant: cleaned.merchant,
        date: cleaned.date,
        amount: cleaned.amount,
        category: cleaned.category,
      };
      setResult(cleaned);
      setStatus("review");
    } catch (e: any) {
      setError(e?.message ?? "خطأ غير متوقع");
      setStatus("idle");
    }
  };

  const save = async () => {
    if (!result) return;
    setStatus("saving");
    try {
      await create.mutateAsync({
        wallet_id: walletId || null,
        type: "expense",
        amount: result.amount,
        title: result.merchant,
        category: result.category,
        note: result.note ?? undefined,
        icon: "🧾",
        occurred_at: result.date ? new Date(result.date).toISOString() : undefined,
      });
      // Learn the (merchant → category) choice for next time
      try {
        await learn({ data: { merchant: result.merchant, category: result.category } });
      } catch {
        /* learning is best-effort */
      }
      // Log the diff between the AI's initial output and the saved values
      try {
        const before = originalRef.current;
        if (before) {
          await logReview({
            data: {
              decision: "saved",
              confidence: result.confidence ?? null,
              before,
              after: {
                merchant: result.merchant,
                date: result.date,
                amount: result.amount,
                category: result.category,
              },
            },
          });
        }
      } catch {
        /* review logging is best-effort */
      }
      reset();
      onClose();
    } catch (e: any) {
      setError(e?.message ?? "تعذّر الحفظ");
      setStatus("review");
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur p-4">
      <div className="card-glass rounded-2xl p-6 w-full max-w-lg">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-display font-bold text-lg flex items-center gap-2">
            <ScanLine className="w-5 h-5 text-primary" /> مسح إيصال بالذكاء الاصطناعي
          </h3>
          <button
            onClick={() => {
              reset();
              onClose();
            }}
            className="w-8 h-8 grid place-items-center rounded-lg hover:bg-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {status === "idle" && !preview && (
          <div>
            <button
              onClick={() => fileRef.current?.click()}
              className="w-full border-2 border-dashed border-border rounded-2xl p-8 flex flex-col items-center gap-3 hover:border-primary transition"
            >
              <Upload className="w-8 h-8 text-primary" />
              <div className="text-sm font-semibold">ارفع صورة الإيصال</div>
              <div className="text-xs text-muted-foreground">
                سيتم استخراج المتجر، التاريخ، المبلغ، والفئة تلقائياً
              </div>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onFile(f);
              }}
            />
            {error && <div className="mt-3 text-xs text-rose-400">{error}</div>}
          </div>
        )}

        {status === "scanning" && (
          <div className="text-center py-10">
            {preview && (
              <img
                src={preview}
                alt="receipt"
                className="max-h-48 mx-auto rounded-xl mb-4 opacity-70"
              />
            )}
            <Loader2 className="w-6 h-6 mx-auto animate-spin text-primary mb-2" />
            <div className="text-sm text-muted-foreground">جاري قراءة الإيصال...</div>
          </div>
        )}

        {status !== "idle" && status !== "scanning" && result && (
          <div className="space-y-4">
            {preview && (
              <img
                src={preview}
                alt="receipt"
                className="max-h-40 mx-auto rounded-xl border border-border"
              />
            )}
            {typeof result.confidence === "number" && (
              <>
                <ConfidenceBar value={result.confidence} />
                {result.confidence < threshold && (
                  <div className="flex items-start gap-2 text-xs bg-amber-500/10 border border-amber-500/30 text-amber-300 rounded-lg p-3">
                    <AlertTriangle className="w-4 h-4 mt-0.5 flex-none" />
                    <div>
                      درجة الثقة أقل من الحد الذي حدّدته (
                      {Math.round(threshold * 100)}%). راجع كل الحقول يدوياً قبل الحفظ —
                      سيتم تعلّم اختياراتك (المتجر → الفئة) لتحسين المرات القادمة.
                    </div>
                  </div>
                )}
              </>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="المتجر"
                value={result.merchant}
                onChange={(v) => setResult({ ...result, merchant: v })}
              />
              <Field
                label="الفئة"
                value={result.category}
                onChange={(v) => setResult({ ...result, category: v })}
              />
              <Field
                label="المبلغ"
                value={String(result.amount)}
                type="number"
                onChange={(v) => setResult({ ...result, amount: Number(v) })}
              />
              <Field
                label="التاريخ"
                type="date"
                value={result.date ?? ""}
                onChange={(v) => setResult({ ...result, date: v || null })}
              />
            </div>
            {result.raw_text && (
              <details className="rounded-lg border border-border/60 bg-background/30 px-3 py-2">
                <summary className="text-xs font-semibold cursor-pointer text-muted-foreground">
                  عرض النص المستخرج من الإيصال
                </summary>
                <pre className="mt-2 text-[11px] leading-relaxed whitespace-pre-wrap max-h-40 overflow-auto text-muted-foreground">
{result.raw_text}
                </pre>
              </details>
            )}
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
            {error && <div className="text-xs text-rose-400">{error}</div>}
            <div className="flex gap-2">
              <button
                onClick={reset}
                className="flex-1 py-2.5 rounded-lg border border-border text-sm font-semibold"
              >
                إعادة المسح
              </button>
              <button
                onClick={save}
                disabled={status === "saving"}
                className="flex-1 py-2.5 rounded-lg gradient-primary text-primary-foreground font-semibold text-sm shadow-glow disabled:opacity-50"
              >
                {status === "saving" ? "جاري الحفظ..." : "إنشاء المعاملة"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <div>
      <label className="text-xs text-muted-foreground mb-1 block">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
      />
    </div>
  );
}

function ConfidenceBar({ value }: { value: number }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  const tone =
    pct >= 80
      ? { bar: "bg-emerald-500", text: "text-emerald-400", label: "دقة عالية" }
      : pct >= 55
        ? { bar: "bg-amber-500", text: "text-amber-400", label: "دقة متوسطة — راجع البيانات" }
        : { bar: "bg-rose-500", text: "text-rose-400", label: "دقة منخفضة — تحقق من كل حقل" };
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-muted-foreground">درجة ثقة القراءة</span>
        <span className={`font-semibold ${tone.text}`}>
          {pct}% — {tone.label}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div className={`h-full ${tone.bar}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
