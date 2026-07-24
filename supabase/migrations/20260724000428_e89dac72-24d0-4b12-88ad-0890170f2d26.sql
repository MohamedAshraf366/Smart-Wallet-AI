
CREATE TABLE public.ocr_review_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  transaction_id UUID NULL,
  decision TEXT NOT NULL DEFAULT 'saved',
  confidence NUMERIC NULL,
  merchant_before TEXT NULL,
  merchant_after TEXT NULL,
  date_before TEXT NULL,
  date_after TEXT NULL,
  amount_before NUMERIC NULL,
  amount_after NUMERIC NULL,
  category_before TEXT NULL,
  category_after TEXT NULL,
  changed_fields TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ocr_review_log TO authenticated;
GRANT ALL ON public.ocr_review_log TO service_role;

ALTER TABLE public.ocr_review_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own ocr review log"
  ON public.ocr_review_log FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX ocr_review_log_user_id_created_at_idx
  ON public.ocr_review_log (user_id, created_at DESC);

-- Enable realtime for monthly_report_logs so the status page can update live
ALTER TABLE public.monthly_report_logs REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.monthly_report_logs;
