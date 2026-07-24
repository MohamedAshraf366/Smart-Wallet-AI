import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export type InvoiceItem = { description: string; quantity: number; unit_price: number };
export type Invoice = {
  id: string;
  user_id: string;
  number: string;
  client_name: string;
  client_email: string | null;
  currency: string;
  subtotal: number;
  tax_rate: number;
  total: number;
  status: "draft" | "sent" | "paid" | "overdue" | "cancelled";
  issue_date: string;
  due_date: string | null;
  items: InvoiceItem[];
  notes: string | null;
  pdf_url: string | null;
  created_at: string;
  updated_at: string;
};

export function useInvoices() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["invoices", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Invoice[]> => {
      const { data, error } = await (supabase as any)
        .from("invoices").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((r: any) => ({
        ...r,
        subtotal: Number(r.subtotal),
        tax_rate: Number(r.tax_rate),
        total: Number(r.total),
        items: Array.isArray(r.items) ? r.items : [],
      }));
    },
  });
}

export function useCreateInvoice() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: {
      client_name: string; client_email?: string;
      items: InvoiceItem[]; tax_rate?: number;
      currency?: string; due_date?: string | null; notes?: string;
    }) => {
      if (!user) throw new Error("Not authenticated");
      const subtotal = input.items.reduce((s, i) => s + i.quantity * i.unit_price, 0);
      const tax_rate = input.tax_rate ?? 15;
      const total = subtotal * (1 + tax_rate / 100);
      const number = `INV-${Date.now().toString().slice(-6)}`;
      const { data, error } = await (supabase as any).from("invoices").insert({
        user_id: user.id,
        number,
        client_name: input.client_name,
        client_email: input.client_email ?? null,
        currency: input.currency ?? "EGP",
        subtotal, tax_rate, total,
        status: "draft",
        due_date: input.due_date ?? null,
        items: input.items,
        notes: input.notes ?? null,
      }).select().single();
      if (error) throw error;
      return data as Invoice;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invoices"] }),
  });
}

export function useUpdateInvoiceStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; status: Invoice["status"]; pdf_url?: string }) => {
      const { error } = await (supabase as any).from("invoices")
        .update({ status: input.status, ...(input.pdf_url ? { pdf_url: input.pdf_url } : {}) })
        .eq("id", input.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invoices"] }),
  });
}

export function useDeleteInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from("invoices").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invoices"] }),
  });
}
