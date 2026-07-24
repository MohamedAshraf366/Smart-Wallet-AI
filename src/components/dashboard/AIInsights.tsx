import { useState } from "react";
import { motion } from "motion/react";
import { Sparkles, Send, Loader2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/useAuth";
import { askAdvisor } from "@/lib/ai-advisor.functions";
import { aiInsights, savingsGoals } from "@/lib/mock-data";

const fmt = (n: number) => new Intl.NumberFormat("ar-EG").format(n);

const suggestions = [
  "كيف أقلل مصروفاتي؟",
  "أين أنفقت أكثر هذا الشهر؟",
  "اقترح ميزانية لي",
];

export function AIInsights() {
  const { user } = useAuth();
  const ask = useServerFn(askAdvisor);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(q: string) {
    if (!q.trim() || loading) return;
    setLoading(true);
    setError(null);
    setAnswer(null);
    try {
      const res = await ask({ data: { question: q } });
      setAnswer(res.answer);
    } catch (e: any) {
      setError(e?.message ?? "تعذر الاتصال");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card-glass rounded-2xl p-5 h-full flex flex-col">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg gradient-primary grid place-items-center shadow-glow">
          <Sparkles className="w-4 h-4 text-primary-foreground" />
        </div>
        <div>
          <h2 className="text-lg font-display font-bold">مستشار الذكاء الاصطناعي</h2>
          <p className="text-xs text-muted-foreground">
            {user ? "يحلل بياناتك الحقيقية" : "سجّل الدخول لتحليل مخصص"}
          </p>
        </div>
      </div>

      {!user && (
        <div className="flex flex-col gap-3 mb-4">
          {aiInsights.slice(0, 3).map((ai, i) => (
            <motion.div
              key={ai.id}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
              className="border rounded-xl p-3 bg-primary/10 border-primary/30 text-primary-glow"
            >
              <div className="text-sm font-semibold mb-0.5">{ai.title}</div>
              <p className="text-xs leading-relaxed opacity-90">{ai.body}</p>
            </motion.div>
          ))}
        </div>
      )}

      {user && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto mb-3 min-h-[120px]">
            {!answer && !loading && !error && (
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => submit(s)}
                    className="text-[11px] px-3 py-1.5 rounded-full bg-background/40 border border-border hover:border-primary hover:text-primary transition"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> يحلل بياناتك...
              </div>
            )}
            {error && <div className="text-xs text-rose-400">{error}</div>}
            {answer && (
              <div className="text-sm leading-relaxed whitespace-pre-wrap bg-background/30 rounded-xl p-3 border border-border/50">
                {answer}
              </div>
            )}
          </div>
          <form
            onSubmit={(e) => { e.preventDefault(); submit(question); setQuestion(""); }}
            className="flex gap-2"
          >
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="اسأل عن أموالك..."
              disabled={loading}
              className="flex-1 bg-background/40 border border-border rounded-full px-4 py-2 text-sm outline-none focus:border-primary disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="w-9 h-9 rounded-full gradient-primary text-primary-foreground grid place-items-center shadow-glow disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export function SavingsGoals() {
  return (
    <div className="card-glass rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-display font-bold">أهداف الادخار</h2>
        <button className="text-xs text-primary-glow hover:underline">+ هدف جديد</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {savingsGoals.map((g, i) => {
          const pct = Math.round((g.current / g.target) * 100);
          return (
            <motion.div
              key={g.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="rounded-xl border border-border p-4 bg-card/40"
            >
              <div className="flex items-center gap-2 mb-3">
                <span className="text-2xl">{g.emoji}</span>
                <div>
                  <div className="text-sm font-semibold">{g.title}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {fmt(g.current)} / {fmt(g.target)} ج.م
                  </div>
                </div>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.8, delay: 0.2 + i * 0.1 }}
                  className="h-full gradient-primary"
                />
              </div>
              <div className="mt-2 text-xs text-primary-glow font-semibold">{pct}%</div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
