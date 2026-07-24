import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateText } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

const Input = z.object({ question: z.string().min(1).max(500) });

export const askAdvisor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => Input.parse(raw))
  .handler(async ({ data, context }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");

    const supabase = context.supabase as any;
    const [{ data: wallets }, { data: txs }, { data: goals }] = await Promise.all([
      supabase.from("wallets").select("name,type,balance,currency"),
      supabase
        .from("transactions")
        .select("type,amount,category,title,occurred_at")
        .order("occurred_at", { ascending: false })
        .limit(80),
      supabase.from("goals").select("title,target_amount,current_amount,due_date"),
    ]);

    const totalBalance = (wallets ?? []).reduce((s: number, w: any) => s + Number(w.balance ?? 0), 0);
    const income = (txs ?? []).filter((t: any) => t.type === "income").reduce((s: number, t: any) => s + Number(t.amount), 0);
    const expense = (txs ?? []).filter((t: any) => t.type === "expense").reduce((s: number, t: any) => s + Number(t.amount), 0);

    const byCategory: Record<string, number> = {};
    for (const t of txs ?? []) {
      if (t.type !== "expense") continue;
      const c = t.category ?? "غير مصنف";
      byCategory[c] = (byCategory[c] ?? 0) + Number(t.amount);
    }
    const topCategories = Object.entries(byCategory).sort((a, b) => b[1] - a[1]).slice(0, 6);

    const context_summary = `
بيانات المستخدم (آخر 80 معاملة):
- عدد المحافظ: ${(wallets ?? []).length} | الرصيد الإجمالي: ${totalBalance.toFixed(2)} ج.م
- إجمالي الدخل الأخير: ${income.toFixed(2)} ج.م
- إجمالي المصروفات الأخيرة: ${expense.toFixed(2)} ج.م
- الفارق (ادخار محتمل): ${(income - expense).toFixed(2)} ج.م
- أعلى الفئات إنفاقاً: ${topCategories.map(([c, v]) => `${c} (${v.toFixed(0)})`).join("، ") || "لا يوجد"}
- الأهداف: ${(goals ?? []).map((g: any) => `${g.title} ${Number(g.current_amount).toFixed(0)}/${Number(g.target_amount).toFixed(0)}`).join("، ") || "لا يوجد"}
`.trim();

    const gateway = createLovableAiGatewayProvider(key);
    try {
      const result = await generateText({
        model: gateway("google/gemini-2.5-flash"),
        messages: [
          {
            role: "system",
            content:
              "أنت مستشار مالي عربي ودود ومختصر. أجب بالعربية الفصحى بأسلوب واضح مباشر، واستند دائماً لبيانات المستخدم المرفقة. قدّم توصيات عملية وأرقاماً محددة عندما يمكن. اذكر أن هذه اقتراحات وليست نصائح استثمارية.",
          },
          { role: "user", content: `${context_summary}\n\nالسؤال: ${data.question}` },
        ],
      });
      return { answer: result.text };
    } catch (e: any) {
      const msg: string = e?.message ?? "";
      if (msg.includes("429")) return { answer: "تم تجاوز الحد المسموح للاستخدام مؤقتاً. حاول بعد قليل." };
      if (msg.includes("402")) return { answer: "انتهت الرصيد المخصص للذكاء الاصطناعي. يرجى إضافة رصيد." };
      return { answer: "تعذر توليد إجابة الآن. حاول مرة أخرى." };
    }
  });
