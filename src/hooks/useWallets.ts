import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export type Wallet = {
  id: string;
  user_id: string;
  name: string;
  type: "cash" | "bank" | "card" | "crypto" | "savings" | "investment";
  balance: number;
  currency: string;
  color: string;
  icon: string | null;
  created_at: string;
  updated_at: string;
};

export function useWallets() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["wallets", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Wallet[]> => {
      const { data, error } = await (supabase as any)
        .from("wallets")
        .select("*")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []).map((w: any) => ({ ...w, balance: Number(w.balance) }));
    },
  });
}

export function useCreateWallet() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: {
      name: string;
      type: Wallet["type"];
      balance: number;
      currency: string;
      color?: string;
    }) => {
      if (!user) throw new Error("Not authenticated");
      const { data, error } = await (supabase as any)
        .from("wallets")
        .insert({
          user_id: user.id,
          name: input.name,
          type: input.type,
          balance: input.balance,
          currency: input.currency,
          color: input.color ?? "from-primary to-accent-pink",
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["wallets"] }),
  });
}

export function useDeleteWallet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from("wallets").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["wallets"] });
      qc.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
}
