export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      goals: {
        Row: {
          color: string | null
          created_at: string
          current_amount: number
          due_date: string | null
          icon: string | null
          id: string
          target_amount: number
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          current_amount?: number
          due_date?: string | null
          icon?: string | null
          id?: string
          target_amount: number
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string | null
          created_at?: string
          current_amount?: number
          due_date?: string | null
          icon?: string | null
          id?: string
          target_amount?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      invoices: {
        Row: {
          client_email: string | null
          client_name: string
          created_at: string
          currency: string
          due_date: string | null
          id: string
          issue_date: string
          items: Json
          notes: string | null
          number: string
          pdf_url: string | null
          status: string
          subtotal: number
          tax_rate: number
          total: number
          updated_at: string
          user_id: string
        }
        Insert: {
          client_email?: string | null
          client_name: string
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          issue_date?: string
          items?: Json
          notes?: string | null
          number: string
          pdf_url?: string | null
          status?: string
          subtotal?: number
          tax_rate?: number
          total?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          client_email?: string | null
          client_name?: string
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          issue_date?: string
          items?: Json
          notes?: string | null
          number?: string
          pdf_url?: string | null
          status?: string
          subtotal?: number
          tax_rate?: number
          total?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      monthly_report_logs: {
        Row: {
          created_at: string
          error: string | null
          id: string
          month: string
          pdf_url: string | null
          status: string
          test_run: boolean
          user_id: string
        }
        Insert: {
          created_at?: string
          error?: string | null
          id?: string
          month: string
          pdf_url?: string | null
          status: string
          test_run?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          error?: string | null
          id?: string
          month?: string
          pdf_url?: string | null
          status?: string
          test_run?: boolean
          user_id?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          budget_alerts: boolean
          channel_email: boolean
          channel_inapp: boolean
          created_at: string
          invoice_alerts: boolean
          low_balance_alerts: boolean
          monthly_report_email: boolean
          ocr_confidence_threshold: number
          quiet_hours_end: string | null
          quiet_hours_start: string | null
          subscription_alerts: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          budget_alerts?: boolean
          channel_email?: boolean
          channel_inapp?: boolean
          created_at?: string
          invoice_alerts?: boolean
          low_balance_alerts?: boolean
          monthly_report_email?: boolean
          ocr_confidence_threshold?: number
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          subscription_alerts?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          budget_alerts?: boolean
          channel_email?: boolean
          channel_inapp?: boolean
          created_at?: string
          invoice_alerts?: boolean
          low_balance_alerts?: boolean
          monthly_report_email?: boolean
          ocr_confidence_threshold?: number
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          subscription_alerts?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ocr_review_log: {
        Row: {
          amount_after: number | null
          amount_before: number | null
          category_after: string | null
          category_before: string | null
          changed_fields: string[]
          confidence: number | null
          created_at: string
          date_after: string | null
          date_before: string | null
          decision: string
          id: string
          merchant_after: string | null
          merchant_before: string | null
          transaction_id: string | null
          user_id: string
        }
        Insert: {
          amount_after?: number | null
          amount_before?: number | null
          category_after?: string | null
          category_before?: string | null
          changed_fields?: string[]
          confidence?: number | null
          created_at?: string
          date_after?: string | null
          date_before?: string | null
          decision?: string
          id?: string
          merchant_after?: string | null
          merchant_before?: string | null
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          amount_after?: number | null
          amount_before?: number | null
          category_after?: string | null
          category_before?: string | null
          changed_fields?: string[]
          confidence?: number | null
          created_at?: string
          date_after?: string | null
          date_before?: string | null
          decision?: string
          id?: string
          merchant_after?: string | null
          merchant_before?: string | null
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      receipt_learning: {
        Row: {
          category: string
          count: number
          created_at: string
          id: string
          merchant: string
          merchant_normalized: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category: string
          count?: number
          created_at?: string
          id?: string
          merchant: string
          merchant_normalized: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          count?: number
          created_at?: string
          id?: string
          merchant?: string
          merchant_normalized?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
