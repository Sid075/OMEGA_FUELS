# OMEGA FUELS

**OMEGA FUELS** is a web-based petrol pump management, daily shift entry, and financial reconciliation system built to replace manual registers and disconnected spreadsheets with one centralized application.

It is designed for real commercial petrol pump operations where **financial accuracy, traceability, database-level access control, and recoverability** are essential.

---

## Key Features

### 1. Centralized Daily Shift Entry (`/shifts`)
All daily pump operations are recorded through a single unified workflow:
1. **Shift & Staff Assignment**: Open a new shift (Morning / Evening / Night) or select an existing shift and assign active staff.
2. **Nozzle Machine Readings**: Record opening and closing meter readings and test fuel for the station's **Petrol (`P-01`)** and **Diesel (`D-01`)** nozzles, with live-calculated net litres sold and sales value using the shift's locked fuel price.
3. **Payment Collections**: Separate tracking for **Cash**, **GPay / UPI**, **Card / Swipe**, and **Credit Given**.
4. **Credit Given & Repayments**: Select the customer (with live Credit Book balance) when issuing credit or receiving repayments (`Cash` increases station cash; `UPI`/`Bank` increases digital collections). Automatically updates the customer's Credit Book ledger.
5. **Other Product Sales**: Type product names directly with quantity, unit price, and payment method.
6. **Fuel Usage**: Record test fuel, generator fuel, and other internal usage (reduces stock without counting as sales).
7. **Expenses, Advances, Withdrawals, Chitti & Cash/Bank**: Record shift expenses, employee advances, withdrawals, owner cash collections, bank deposits, and **Chitti** payouts (deducted from Cash by default, or Bank).
8. **Live Shift Summary & Close**: Automatically calculates total sales, payment breakdown, credit given/received, Chitti, outflows, and **Expected Closing Cash**, with **Save Draft** and **Save & Close** actions.

### 2. Oversight, Ledgers & Reconciliation Modules
- **Dashboard (`/`)**: KPI summary cards, multi-segment payment pipeline bar, fuel stock and receivables/payables charts, shift-wise cash vs. digital flow, and a **Follow-up Today** action queue.
- **Fuel Sales & Prices (`/fuel-sales`)**: Nozzle meter history and Admin-only fuel price updates with effective dates (historical shift sales are never recalculated).
- **Other Products (`/other-products`)**: Non-fuel product catalog and sales history.
- **Credit Book (`/credit-book`)**: Customer master, expandable transaction ledgers, and outstanding receivables tracking.
- **Fuel Stock & Loads (`/fuel-stock`)**: Tanker deliveries, supplier payables, internal fuel usage, and optional physical tank dip measurements.
- **Cash & Bank (`/cash-bank`)**: Chronological audit of owner collections, employee advances, withdrawals, and cash ↔ bank transfers with approval flags.
- **Load-to-Load Reconciliation (`/reconciliation`)**: Compares expected vs. actual balances across 6 explicit buckets:
  1. Physical cash difference
  2. Bank balance difference
  3. Outstanding customer credit
  4. Supplier payable
  5. Fuel stock discrepancy (Petrol / Diesel)
  6. Unexplained financial difference
- **Reports (`/reports`)**: Revenue report with horizontal bar breakdown, expandable shift drill-down, CSV export, and financial audit trail.
- **Settings & Backups (`/settings`)**: Staff roster management (add, activate/deactivate, remove), RLS security status, and full `.json` station backup export.

---

## Critical Accounting Rules

- **Immutable Historical Prices**: Changing today's petrol/diesel price only affects future readings.
- **Credit vs. Cash**: Credit issued creates a receivable (not money collected). Cash credit repayments increase physical cash; UPI/Bank repayments increase bank balance; neither counts as new sales revenue.
- **Chitti**: Recorded as money given out during a shift and deducted from Cash (or Bank), without a separate Chitti ledger or settlement workflow.
- **Internal Fuel Usage**: Test and generator fuel reduce fuel stock only — never counted as sales or collections.
- **Transfers**: Cash-to-bank deposits and bank-to-cash withdrawals move balances without double-counting income or expenses.
- **Non-Destructive Auditability**: Financial reversals and soft deletes preserve audit history.

---

## Technology Architecture

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 19 + TypeScript + Vite 6 | Fast, type-safe single-page application |
| **Styling & Motion** | Tailwind CSS v4 + Framer Motion | Dual Light/Dark theme and smooth UI animations |
| **Charts & Icons** | Recharts + Lucide React | Financial visualizations and iconography |
| **State & Routing** | Zustand + TanStack Query + React Router v7 | Operational state, caching, and navigation |
| **Database & Auth** | Supabase (PostgreSQL + Auth + RLS) | Relational storage, row-level security, and audit triggers |
| **Hosting** | Cloudflare Pages | Static frontend deployment |

---

## Project Structure

```text
OMEGA_FUELS/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── .env.example
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql          # Relational tables, precision & generated columns
│       ├── 002_rls_policies.sql            # Admin vs Manager Row Level Security
│       ├── 003_functions.sql               # Audit triggers & atomic close_shift()
│       └── 004_centralized_shift_chitti.sql# Shift-level Chitti fields
└── src/
    ├── App.tsx                             # Router & theme/auth wrapper
    ├── main.tsx                            # Application entry point
    ├── styles/globals.css                  # Light & dark theme CSS variables
    ├── types/index.ts                      # Domain TypeScript interfaces
    ├── lib/
    │   ├── supabase.ts                     # Supabase client setup
    │   └── utils.ts                        # INR, Litres, DD/MM/YYYY & CSV helpers
    ├── stores/
    │   ├── pumpStore.ts                    # Zustand store & accounting selectors
    │   └── themeStore.ts                   # Theme & sidebar state
    ├── components/
    │   ├── layout/                         # Sidebar, TopBar, MainLayout
    │   └── shared/                         # KPICard, AnimatedNumber, StatusBadge, ToastContainer
    └── features/
        ├── auth/LoginPage.tsx              # Role-aware sign-in (Admin / Manager)
        ├── dashboard/DashboardPage.tsx     # Financial overview & Follow-up queue
        ├── shifts/ShiftsPage.tsx           # Centralized 10-step Shift Entry workspace
        ├── fuel-sales/FuelSalesPage.tsx    # Nozzle readings & fuel price history
        ├── other-products/OtherProductsPage.tsx
        ├── credit-book/CreditBookPage.tsx  # Customer credit ledgers
        ├── fuel-stock/FuelStockPage.tsx    # Deliveries, usage & tank dips
        ├── cash-bank/CashBankPage.tsx      # Withdrawals, deposits & owner collections
        ├── reconciliation/ReconciliationPage.tsx # Load-to-load audit
        ├── reports/ReportsPage.tsx         # Revenue report, CSV export & audit log
        └── settings/SettingsPage.tsx       # Staff roster & JSON backup export
```

---

## How to Run Locally

### Prerequisites
- **Node.js** 20+ (tested on Node v24.18.0) and **npm**

### 1. Install Dependencies
```powershell
npm install
```

### 2. Start the Development Server
```powershell
npm run dev
```
Open **http://localhost:5173/** in your browser.
- Use the **Light / Dark** toggle in the top bar to switch themes.
- Use the **Switch** button in the bottom-left sidebar to test **Admin (Owner)** vs **Manager** roles.

### 3. Build for Production
```powershell
npm run build
```
Outputs the static production bundle to `dist/`.

### 4. Connect Live Supabase (Optional)
The app runs out-of-the-box with local operational seed data. To connect your own Supabase project:
1. Copy `.env.example` to `.env.local` and set:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```
2. Run the SQL files in `supabase/migrations/` in order (`001` → `004`) inside your Supabase SQL Editor.
