CREATE TABLE public.monthly_report_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  month text NOT NULL,
  status text NOT NULL,
  error text,
  pdf_url text,
  test_run boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
GRANT SELECT ON public.monthly_report_logs TO authenticated;
GRANT ALL ON public.monthly_report_logs TO service_role;
ALTER TABLE public.monthly_report_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own report logs" ON public.monthly_report_logs
  FOR SELECT USING (auth.uid() = user_id);
CREATE INDEX idx_monthly_report_logs_user_created ON public.monthly_report_logs (user_id, created_at DESC);