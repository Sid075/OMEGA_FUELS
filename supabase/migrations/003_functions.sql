-- OMEGA FUELS: Atomic PostgreSQL Functions & Audit Triggers

-- 1. Generic Audit Trigger
CREATE OR REPLACE FUNCTION public.fn_audit_trigger()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.audit_log (table_name, record_id, action, new_data, performed_by)
    VALUES (TG_TABLE_NAME, NEW.id, 'INSERT', to_jsonb(NEW), auth.uid());
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.audit_log (
      table_name, record_id, action, old_data, new_data, performed_by
    ) VALUES (
      TG_TABLE_NAME,
      NEW.id,
      CASE WHEN NEW.is_deleted = true AND OLD.is_deleted = false THEN 'SOFT_DELETE' ELSE 'UPDATE' END,
      to_jsonb(OLD),
      to_jsonb(NEW),
      auth.uid()
    );
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach audit triggers to critical financial tables
CREATE TRIGGER trg_audit_fuel_prices AFTER INSERT OR UPDATE ON public.fuel_prices FOR EACH ROW EXECUTE FUNCTION public.fn_audit_trigger();
CREATE TRIGGER trg_audit_nozzle_readings AFTER INSERT OR UPDATE ON public.nozzle_readings FOR EACH ROW EXECUTE FUNCTION public.fn_audit_trigger();
CREATE TRIGGER trg_audit_credit_tx AFTER INSERT OR UPDATE ON public.credit_transactions FOR EACH ROW EXECUTE FUNCTION public.fn_audit_trigger();
CREATE TRIGGER trg_audit_deliveries AFTER INSERT OR UPDATE ON public.fuel_deliveries FOR EACH ROW EXECUTE FUNCTION public.fn_audit_trigger();
CREATE TRIGGER trg_audit_expenses AFTER INSERT OR UPDATE ON public.expenses FOR EACH ROW EXECUTE FUNCTION public.fn_audit_trigger();
CREATE TRIGGER trg_audit_movements AFTER INSERT OR UPDATE ON public.cash_bank_movements FOR EACH ROW EXECUTE FUNCTION public.fn_audit_trigger();

-- 2. Atomic Shift Close & Snapshot Function
CREATE OR REPLACE FUNCTION public.close_shift(p_shift_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_shift RECORD;
BEGIN
  SELECT * INTO v_shift FROM public.shifts WHERE id = p_shift_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Shift not found';
  END IF;
  IF v_shift.status <> 'open' THEN
    RAISE EXCEPTION 'Shift is already %', v_shift.status;
  END IF;

  UPDATE public.shifts
  SET status = 'closed',
      ended_at = now(),
      closed_by = auth.uid()
  WHERE id = p_shift_id;

  RETURN jsonb_build_object('shift_id', p_shift_id, 'status', 'closed', 'ended_at', now());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
