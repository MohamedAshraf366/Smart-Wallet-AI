import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export type NotificationPrefs = {
  user_id: string;
  budget_alerts: boolean;
  invoice_alerts: boolean;
  subscription_alerts: boolean;
  low_balance_alerts: boolean;
  channel_email: boolean;
  channel_inapp: boolean;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
  monthly_report_email: boolean;
  ocr_confidence_threshold: number;
};

const defaults = {
  budget_alerts: true,
  invoice_alerts: true,
  subscription_alerts: true,
  low_balance_alerts: true,
  channel_email: true,
  channel_inapp: true,
  quiet_hours_start: null,
  quiet_hours_end: null,
  monthly_report_email: false,
  ocr_confidence_threshold: 70,
};

export function useNotificationPrefs() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["notification_prefs", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<NotificationPrefs> => {
      const { data, error } = await (supabase as any)
        .from("notification_preferences")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return (data ?? { user_id: user!.id, ...defaults }) as NotificationPrefs;
    },
  });
}

export function useUpdateNotificationPrefs() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (patch: Partial<NotificationPrefs>) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await (supabase as any)
        .from("notification_preferences")
        .upsert({ user_id: user.id, ...defaults, ...patch }, { onConflict: "user_id" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notification_prefs"] }),
  });
}
