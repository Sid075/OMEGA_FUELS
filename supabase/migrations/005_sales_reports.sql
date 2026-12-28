-- OMEGA FUELS: Custom Sales Reports Persistence & RLS
CREATE TABLE IF NOT EXISTS public.sales_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_name TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  fuel_filter TEXT NOT NULL CHECK (fuel_filter IN ('all', 'PETROL', 'DIESEL', 'OTHER')),
  payment_filter TEXT NOT NULL CHECK (payment_filter IN ('all', 'cash', 'upi', 'card', 'credit')),
  shift_slot_filter TEXT NOT NULL CHECK (shift_slot_filter IN ('all', 'Morning', 'Evening', 'Night')),
  total_petrol_litres NUMERIC(14, 3) NOT NULL DEFAULT 0.000,
  total_diesel_litres NUMERIC(14, 3) NOT NULL DEFAULT 0.000,
  total_fuel_sales NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  total_product_sales NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  total_revenue NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  report_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.sales_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff read sales reports" ON public.sales_reports
  FOR SELECT USING (public.current_user_role() IN ('admin', 'manager'));

CREATE POLICY "Staff insert sales reports" ON public.sales_reports
  FOR INSERT WITH CHECK (public.current_user_role() IN ('admin', 'manager'));

CREATE TRIGGER trg_audit_sales_reports
  AFTER INSERT OR UPDATE ON public.sales_reports
  FOR EACH ROW EXECUTE FUNCTION public.fn_audit_trigger();
