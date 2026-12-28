-- OMEGA FUELS: Centralized Shift Chitti & Shift-Linked Operations
-- Chitti is tracked as a simple shift-level payout (deducted from cash by default) rather than a separate ledger.

ALTER TABLE public.shifts
  ADD COLUMN IF NOT EXISTS chitti_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS chitti_source TEXT NOT NULL DEFAULT 'cash' CHECK (chitti_source IN ('cash', 'bank'));
