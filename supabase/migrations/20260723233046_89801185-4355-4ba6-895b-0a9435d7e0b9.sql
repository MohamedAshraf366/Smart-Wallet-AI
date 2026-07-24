
-- Add monthly report email toggle
ALTER TABLE public.notification_preferences
  ADD COLUMN IF NOT EXISTS monthly_report_email boolean NOT NULL DEFAULT false;

-- Receipt OCR learning: remember merchant → category mappings per user
CREATE TABLE IF NOT EXISTS public.receipt_learning (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  merchant_normalized text NOT NULL,
  merchant text NOT NULL,
  category text NOT NULL,
  count integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, merchant_normalized)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.receipt_learning TO authenticated;
GRANT ALL ON public.receipt_learning TO service_role;

ALTER TABLE public.receipt_learning ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own receipt learning"
  ON public.receipt_learning FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_receipt_learning_updated_at
  BEFORE UPDATE ON public.receipt_learning
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
