import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateText } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

const Input = z.object({
  image_data_url: z.string().min(20),
});

export type OcrReceipt = {
  merchant: string;
  date: string | null; // ISO YYYY-MM-DD
  amount: number;
  category: string;
  currency: string;
  note?: string | null;
  confidence?: number | null; // 0..1
  raw_text?: string | null;
};

function normalizeMerchant(m: string): string {
  return m.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export const scanReceipt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => Input.parse(raw))
  .handler(async ({ data, context }): Promise<{ ok: true; receipt: OcrReceipt; suggestedCategory?: string | null } | { ok: false; error: string }> => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) return { ok: false, error: "Missing LOVABLE_API_KEY" };

    // Fetch top learned merchants as hints (up to 40 most-used)
    const { data: learned } = await context.supabase
      .from("receipt_learning")
      .select("merchant, category, count")
      .order("count", { ascending: false })
      .limit(40);

    const hints =
      (learned ?? [])
        .map((l: any) => `- ${l.merchant} → ${l.category}`)
        .join("\n") || "(لا يوجد)";

    const gateway = createLovableAiGatewayProvider(key);
    try {
      const result = await generateText({
        model: gateway("openai/gpt-5.5"),
        messages: [
          {
            role: "system",
            content:
              "You extract data from receipt images. Reply ONLY with a compact JSON object with the keys: merchant (string), date (YYYY-MM-DD or null), amount (number, total), category (one Arabic word: طعام, نقل, تسوق, ترفيه, صحة, فواتير, أخرى), currency (ISO like EGP, SAR, USD), note (short summary in Arabic), confidence (number between 0 and 1 reflecting how sure you are of merchant+amount+date), raw_text (the full text you read from the receipt, preserving line breaks with \\n). No prose, no code fences.\n\nIf the merchant matches one from the user's history below, prefer its category:\n" +
              hints,
          },
          {
            role: "user",
            content: [
              { type: "text", text: "استخرج بيانات هذا الإيصال." },
              { type: "image_url", image_url: { url: data.image_data_url } },
            ] as any,
          },
        ],
      });

      let text = (result.text ?? "").trim();
      text = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
      const parsed = JSON.parse(text);
      const receipt: OcrReceipt = {
        merchant: String(parsed.merchant ?? "متجر"),
        date: parsed.date ? String(parsed.date) : null,
        amount: Number(parsed.amount ?? 0),
        category: String(parsed.category ?? "أخرى"),
        currency: String(parsed.currency ?? "EGP"),
        note: parsed.note ? String(parsed.note) : null,
        confidence:
          parsed.confidence != null && isFinite(Number(parsed.confidence))
            ? Math.max(0, Math.min(1, Number(parsed.confidence)))
            : null,
        raw_text: parsed.raw_text ? String(parsed.raw_text) : null,
      };
      if (!isFinite(receipt.amount) || receipt.amount <= 0) {
        return { ok: false, error: "تعذر قراءة المبلغ من الإيصال." };
      }

      // Override with a strong local match if we have one
      const norm = normalizeMerchant(receipt.merchant);
      const match = (learned ?? []).find(
        (l: any) => normalizeMerchant(l.merchant) === norm && l.count >= 1,
      );
      const suggestedCategory = match?.category ?? null;
      if (suggestedCategory) receipt.category = suggestedCategory;

      return { ok: true, receipt, suggestedCategory };
    } catch (e: any) {
      const msg: string = e?.message ?? "";
      if (msg.includes("429")) return { ok: false, error: "تم تجاوز الحد المسموح مؤقتاً." };
      if (msg.includes("402")) return { ok: false, error: "انتهى رصيد الذكاء الاصطناعي." };
      return { ok: false, error: "تعذر استخراج بيانات الإيصال. جرّب صورة أوضح." };
    }
  });

const LearnInput = z.object({
  merchant: z.string().min(1).max(200),
  category: z.string().min(1).max(60),
});

export const learnReceipt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => LearnInput.parse(raw))
  .handler(async ({ data, context }) => {
    const merchant_normalized = normalizeMerchant(data.merchant);
    if (!merchant_normalized) return { ok: false as const };

    // Upsert with count increment
    const { data: existing } = await context.supabase
      .from("receipt_learning")
      .select("id, count")
      .eq("user_id", context.userId)
      .eq("merchant_normalized", merchant_normalized)
      .maybeSingle();

    if (existing) {
      await context.supabase
        .from("receipt_learning")
        .update({
          category: data.category,
          merchant: data.merchant,
          count: (existing as any).count + 1,
        })
        .eq("id", (existing as any).id);
    } else {
      await context.supabase.from("receipt_learning").insert({
        user_id: context.userId,
        merchant_normalized,
        merchant: data.merchant,
        category: data.category,
        count: 1,
      });
    }
    return { ok: true as const };
  });
