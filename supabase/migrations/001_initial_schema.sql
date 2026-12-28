-- OMEGA FUELS: Initial Relational Schema (PostgreSQL / Supabase)
-- Enforces decimal precision, non-destructive soft deletes, immutable historical prices, and audit trail.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. IDENTITY & ACCESS
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'manager')) DEFAULT 'manager',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.employees (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id),
  name TEXT NOT NULL,
  phone TEXT,
  designation TEXT NOT NULL DEFAULT 'Attendant',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. FUEL CONFIGURATION & IMMUTABLE PRICE HISTORY
CREATE TABLE public.fuel_types (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT NOT NULL UNIQUE CHECK (code IN ('PETROL', 'DIESEL')),
  name TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'L',
  tank_capacity_litres NUMERIC(12, 3) NOT NULL DEFAULT 20000.000
);

CREATE TABLE public.fuel_prices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  fuel_type_id UUID NOT NULL REFERENCES public.fuel_types(id),
  price_per_litre NUMERIC(10, 2) NOT NULL CHECK (price_per_litre > 0),
  effective_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.nozzles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT NOT NULL UNIQUE,
  fuel_type_id UUID NOT NULL REFERENCES public.fuel_types(id),
  initial_meter NUMERIC(14, 3) NOT NULL DEFAULT 0.000,
  is_active BOOLEAN NOT NULL DEFAULT true
);

-- 3. SHIFTS & OPERATIONS
CREATE TABLE public.shifts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shift_code TEXT NOT NULL UNIQUE,
  shift_date DATE NOT NULL DEFAULT CURRENT_DATE,
  shift_type TEXT NOT NULL CHECK (shift_type IN ('Morning', 'Evening', 'Night')),
  status TEXT NOT NULL CHECK (status IN ('open', 'closed', 'reconciled')) DEFAULT 'open',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ,
  opened_by UUID REFERENCES public.users(id),
  closed_by UUID REFERENCES public.users(id),
  notes TEXT,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.shift_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shift_id UUID NOT NULL REFERENCES public.shifts(id),
  employee_id UUID NOT NULL REFERENCES public.employees(id),
  UNIQUE(shift_id, employee_id)
);

CREATE TABLE public.nozzle_readings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shift_id UUID NOT NULL REFERENCES public.shifts(id),
  nozzle_id UUID NOT NULL REFERENCES public.nozzles(id),
  fuel_type_id UUID NOT NULL REFERENCES public.fuel_types(id),
  opening_reading NUMERIC(14, 3) NOT NULL,
  closing_reading NUMERIC(14, 3) NOT NULL,
  test_litres NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
  net_litres NUMERIC(14, 3) GENERATED ALWAYS AS (closing_reading - opening_reading - test_litres) STORED,
  applied_price NUMERIC(10, 2) NOT NULL, -- Snapshot at shift time; never recalculated
  total_value NUMERIC(14, 2) GENERATED ALWAYS AS (ROUND((closing_reading - opening_reading - test_litres) * applied_price, 2)) STORED,
  recorded_by UUID REFERENCES public.users(id),
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (closing_reading >= opening_reading),
  CHECK (test_litres >= 0)
);

-- 4. OTHER PRODUCTS
CREATE TABLE public.other_products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sku TEXT UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Lubricants',
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  stock_qty NUMERIC(10, 2) NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE public.other_product_sales (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shift_id UUID NOT NULL REFERENCES public.shifts(id),
  product_id UUID NOT NULL REFERENCES public.other_products(id),
  quantity NUMERIC(10, 2) NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL,
  total_amount NUMERIC(14, 2) GENERATED ALWAYS AS (ROUND(quantity * unit_price, 2)) STORED,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'upi', 'card', 'credit')),
  recorded_by UUID REFERENCES public.users(id),
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. PAYMENT COLLECTIONS
CREATE TABLE public.payment_collections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shift_id UUID NOT NULL REFERENCES public.shifts(id),
  cash_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  upi_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  card_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  credit_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  chitti_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  recorded_by UUID REFERENCES public.users(id),
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. CREDIT BOOK & CHITTI (EXPLICITLY SEPARATED)
CREATE TABLE public.customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  phone TEXT,
  vehicle_numbers TEXT,
  credit_limit NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.credit_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES public.customers(id),
  shift_id UUID REFERENCES public.shifts(id),
  tx_type TEXT NOT NULL CHECK (tx_type IN ('issue', 'repayment', 'reversal')),
  payment_mode TEXT CHECK (payment_mode IN ('cash', 'upi', 'bank', 'card')), -- NULL for 'issue'
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  description TEXT,
  tx_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  recorded_by UUID REFERENCES public.users(id),
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.chitti_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shift_id UUID REFERENCES public.shifts(id),
  reference_no TEXT NOT NULL,
  party_name TEXT NOT NULL,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL CHECK (status IN ('open', 'settled', 'reversed')) DEFAULT 'open',
  settled_mode TEXT CHECK (settled_mode IN ('cash', 'upi', 'bank')),
  settled_at TIMESTAMPTZ,
  notes TEXT,
  recorded_by UUID REFERENCES public.users(id),
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. DELIVERIES, SUPPLIERS & STOCK
CREATE TABLE public.suppliers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  contact_info TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE public.fuel_deliveries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id),
  invoice_no TEXT NOT NULL,
  delivery_datetime TIMESTAMPTZ NOT NULL DEFAULT now(),
  petrol_litres NUMERIC(14, 3) NOT NULL DEFAULT 0.000,
  petrol_rate NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  diesel_litres NUMERIC(14, 3) NOT NULL DEFAULT 0.000,
  diesel_rate NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  total_invoice_value NUMERIC(14, 2) NOT NULL,
  amount_paid NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  payment_method TEXT CHECK (payment_method IN ('bank', 'cash', 'upi', 'mixed', 'credit')),
  recorded_by UUID REFERENCES public.users(id),
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.supplier_payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id),
  delivery_id UUID REFERENCES public.fuel_deliveries(id),
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  payment_source TEXT NOT NULL CHECK (payment_source IN ('bank', 'cash', 'upi')),
  payment_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  reference_no TEXT,
  recorded_by UUID REFERENCES public.users(id),
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.fuel_usage (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shift_id UUID REFERENCES public.shifts(id),
  fuel_type_id UUID NOT NULL REFERENCES public.fuel_types(id),
  usage_type TEXT NOT NULL CHECK (usage_type IN ('test', 'generator', 'other')),
  litres NUMERIC(12, 3) NOT NULL CHECK (litres > 0),
  notes TEXT,
  recorded_by UUID REFERENCES public.users(id),
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.tank_measurements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  measured_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  petrol_measured_litres NUMERIC(14, 3),
  diesel_measured_litres NUMERIC(14, 3),
  notes TEXT,
  recorded_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. EXPENSES, WITHDRAWALS & CASH/BANK MOVEMENTS
CREATE TABLE public.expenses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shift_id UUID REFERENCES public.shifts(id),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  category TEXT NOT NULL,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  payment_source TEXT NOT NULL CHECK (payment_source IN ('cash', 'bank', 'upi')),
  description TEXT NOT NULL,
  recorded_by UUID REFERENCES public.users(id),
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.cash_bank_movements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shift_id UUID REFERENCES public.shifts(id),
  movement_type TEXT NOT NULL CHECK (movement_type IN ('owner_collection', 'employee_advance', 'withdrawal', 'bank_deposit', 'bank_to_cash')),
  source_account TEXT NOT NULL CHECK (source_account IN ('cash', 'bank')),
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  recipient TEXT NOT NULL,
  purpose TEXT NOT NULL,
  reference_no TEXT,
  approval_status TEXT NOT NULL CHECK (approval_status IN ('pending', 'approved', 'flagged')) DEFAULT 'approved',
  movement_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  recorded_by UUID REFERENCES public.users(id),
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. LOAD-TO-LOAD RECONCILIATION & AUDIT LOG
CREATE TABLE public.reconciliation_periods (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  period_label TEXT NOT NULL,
  opened_at TIMESTAMPTZ NOT NULL,
  closed_at TIMESTAMPTZ,
  opening_cash NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  opening_bank NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  opening_petrol_litres NUMERIC(14, 3) NOT NULL DEFAULT 0.000,
  opening_diesel_litres NUMERIC(14, 3) NOT NULL DEFAULT 0.000,
  actual_cash NUMERIC(14, 2),
  actual_bank NUMERIC(14, 2),
  actual_petrol_litres NUMERIC(14, 3),
  actual_diesel_litres NUMERIC(14, 3),
  status TEXT NOT NULL CHECK (status IN ('open', 'closed', 'investigating')) DEFAULT 'open',
  notes TEXT,
  closed_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  table_name TEXT NOT NULL,
  record_id UUID NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'SOFT_DELETE', 'REVERSAL')),
  old_data JSONB,
  new_data JSONB,
  performed_by UUID REFERENCES public.users(id),
  performed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
