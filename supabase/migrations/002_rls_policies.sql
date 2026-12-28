-- OMEGA FUELS: Row Level Security (RLS) Policies
-- Enforces Manager vs Admin roles strictly at the database layer.

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fuel_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fuel_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nozzles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shift_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nozzle_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.other_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.other_product_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chitti_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fuel_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fuel_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tank_measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_bank_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reconciliation_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Helper function to fetch authenticated user's role safely
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT AS $$
  SELECT role FROM public.users WHERE id = auth.uid() AND is_active = true;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Users table: Users can read their own profile; only Admin can manage roles/users
CREATE POLICY "Users read own or admin reads all" ON public.users
  FOR SELECT USING (id = auth.uid() OR public.current_user_role() = 'admin');

CREATE POLICY "Only admin inserts or updates users" ON public.users
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- Operational tables: Both Admin and active Manager can read & insert; only Admin can soft-delete or modify historical closed records
CREATE POLICY "Active staff read operations" ON public.shifts
  FOR SELECT USING (public.current_user_role() IN ('admin', 'manager'));

CREATE POLICY "Active staff insert/update open shifts" ON public.shifts
  FOR INSERT WITH CHECK (public.current_user_role() IN ('admin', 'manager'));

CREATE POLICY "Admin updates any shift; manager updates open shifts" ON public.shifts
  FOR UPDATE USING (
    public.current_user_role() = 'admin' OR
    (public.current_user_role() = 'manager' AND status = 'open')
  );

-- Audit log: Read-only for admin, insert-only via triggers (no updates or deletes ever)
CREATE POLICY "Admin reads audit log" ON public.audit_log
  FOR SELECT USING (public.current_user_role() = 'admin');

-- Fuel prices: Readable by all active staff; only Admin can insert new prices
CREATE POLICY "Staff read fuel prices" ON public.fuel_prices
  FOR SELECT USING (public.current_user_role() IN ('admin', 'manager'));

CREATE POLICY "Admin manages fuel prices" ON public.fuel_prices
  FOR INSERT WITH CHECK (public.current_user_role() = 'admin');

-- Reconciliation periods: Readable by admin & manager; only admin can close/finalize
CREATE POLICY "Staff read reconciliation" ON public.reconciliation_periods
  FOR SELECT USING (public.current_user_role() IN ('admin', 'manager'));

CREATE POLICY "Admin manages reconciliation" ON public.reconciliation_periods
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');
