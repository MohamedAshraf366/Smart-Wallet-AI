import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export type Transaction = {
  id: string;
  user_id: string;
  wallet_id: string | null;
  type: "income" | "expense" | "transfer";
  amount: number;
  category: string | null;
  title: string;
  note: string | null;
  icon: string | null;
  occurred_at: string;
  created_at: string;
  updated_at: string;
};

export function useTransactions() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["transactions", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Transaction[]> => {
      const { data, error } = await (supabase as any)
        .from("transactions")
        .select("*")
        .order("occurred_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((t: any) => ({ ...t, amount: Number(t.amount) }));
    },
  });
}

export function useCreateTransaction() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: {
      wallet_id: string | null;
      type: Transaction["type"];
      amount: number;
      title: string;
      category?: string;
      note?: string;
      icon?: string;
      occurred_at?: string;
    }) => {
      if (!user) throw new Error("Not authenticated");
      const { data, error } = await (supabase as any)
        .from("transactions")
        .insert({
          user_id: user.id,
          wallet_id: input.wallet_id,
          type: input.type,
          amount: input.amount,
          title: input.title,
          category: input.category ?? null,
          note: input.note ?? null,
          icon: input.icon ?? null,
          occurred_at: input.occurred_at ?? new Date().toISOString(),
        })
        .select()
        .single();
      if (error) throw error;

      // Adjust wallet balance
      if (input.wallet_id && input.type !== "transfer") {
        const delta = input.type === "income" ? input.amount : -input.amount;
        const { data: w } = await (supabase as any)
          .from("wallets")
          .select("balance")
          .eq("id", input.wallet_id)
          .single();
        if (w) {
          await (supabase as any)
            .from("wallets")
            .update({ balance: Number(w.balance) + delta })
            .eq("id", input.wallet_id);
        }
      }
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["wallets"] });
    },
  });
}

export function useDeleteTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from("transactions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["wallets"] });
    },
  });
}
