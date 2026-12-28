import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  Droplets,
  Fuel,
  Landmark,
  Scale,
  Wallet,
} from 'lucide-react';
import {
  computeFinancialPosition,
  getCustomerBalance,
  getLatestPrice,
  usePumpStore,
} from '@/stores/pumpStore';
import { formatINR, formatLitres } from '@/lib/utils';
import { KPICard } from '@/components/shared/KPICard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { AnimatedNumber } from '@/components/shared/AnimatedNumber';

export function DashboardPage() {
  const state = usePumpStore();
  const [periodFilter, setPeriodFilter] = useState<'cycle' | 'today'>('cycle');

  const pos = useMemo(() => computeFinancialPosition(state), [state]);
  const petrolPrice = getLatestPrice(state.fuelPrices, 'PETROL');
  const dieselPrice = getLatestPrice(state.fuelPrices, 'DIESEL');

  // Pipeline breakdown for the horizontal stacked bar (Phenomenon Inspiration #1)
  const totalCash = state.shifts.reduce((s, sh) => s + sh.payments.cash, 0);
  const totalUPI = state.shifts.reduce((s, sh) => s + sh.payments.upi, 0);
  const totalCard = state.shifts.reduce((s, sh) => s + sh.payments.card, 0);
  const totalCredit = state.shifts.reduce((s, sh) => s + sh.payments.credit, 0);
  const totalChitti = state.shifts.reduce((s, sh) => s + sh.payments.chitti, 0);
  const totalPipeline = Math.max(1, totalCash + totalUPI + totalCard + totalCredit + totalChitti);

  const pipelineSegments = [
    { label: 'Cash', amount: totalCash, color: '#10b981', badge: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400' },
    { label: 'UPI', amount: totalUPI, color: '#0ea5e9', badge: 'bg-sky-500/12 text-sky-600 dark:text-sky-400' },
    { label: 'Card', amount: totalCard, color: '#8b5cf6', badge: 'bg-violet-500/12 text-violet-600 dark:text-violet-400' },
    { label: 'Credit', amount: totalCredit, color: '#f59e0b', badge: 'bg-amber-500/12 text-amber-600 dark:text-amber-400' },
    { label: 'Chitti', amount: totalChitti, color: '#f43f5e', badge: 'bg-rose-500/12 text-rose-600 dark:text-rose-400' },
  ];

  // Chart 1: Stock Overview (Petrol vs Diesel)
  const stockChartData = [
    { name: 'Petrol (L)', litres: Math.round(pos.expectedPetrolStock), fill: '#0ea5e9' },
    { name: 'Diesel (L)', litres: Math.round(pos.expectedDieselStock), fill: '#f97316' },
  ];

  // Chart 2: Receivables & Payables Exposure
  const exposureChartData = [
    { name: 'Credit Due', amount: Math.round(pos.outstandingReceivables), fill: '#f59e0b' },
    { name: 'Chitti Paid', amount: Math.round(totalChitti), fill: '#f43f5e' },
    { name: 'Supplier Due', amount: Math.round(pos.supplierPayables), fill: '#ef4444' },
  ];

  // Chart 3: Shift-wise Cash vs Digital Flow
  const shiftFlowData = [...state.shifts]
    .reverse()
    .map((sh) => ({
      name: sh.shiftCode.replace('SH-2611-', ''),
      Cash: sh.payments.cash,
      Digital: sh.payments.upi + sh.payments.card,
      Credit: sh.payments.credit,
    }));

  // Follow-up Action Queue (Right Panel matching Phenomenon Inspiration #1)
  const pendingWithdrawals = state.movements.filter((m) => m.approvalStatus === 'pending');
  const topDebtor = state.customers
    .map((c) => ({ ...c, balance: getCustomerBalance(c.id, state.creditTransactions) }))
    .sort((a, b) => b.balance - a.balance)[0];
  const activeShift = state.shifts.find((s) => s.status === 'open');
  const recon = state.reconciliationPeriods[0];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">Dashboard</h1>
          <p className="text-xs text-[var(--text-muted)]">
            Live pump position • Petrol ₹{petrolPrice.toFixed(2)}/L • Diesel ₹{dieselPrice.toFixed(2)}/L
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setPeriodFilter('cycle')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors ${
                periodFilter === 'cycle'
                  ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              Current Load Cycle
            </button>
            <button
              type="button"
              onClick={() => setPeriodFilter('today')}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                periodFilter === 'today'
                  ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Today
            </button>
          </div>

          <Link
            to="/reconciliation"
            className="flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-medium text-white shadow-sm shadow-orange-500/20 transition-opacity hover:opacity-95"
          >
            <Scale className="h-3.5 w-3.5" />
            Reconcile
          </Link>
        </div>
      </div>

      {/* Main 12-column Grid: 8 cols analytics + 4 cols Follow-up Today */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          {/* Top KPI Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KPICard
              title="Expected Cash at Pump"
              value={pos.expectedCash}
              formatter={(v) => formatINR(v, false)}
              subtitle="After deposits & expenses"
              icon={<Wallet className="h-4 w-4 text-emerald-500" />}
              copyable
              delay={0}
            />
            <KPICard
              title="Expected Bank Balance"
              value={pos.expectedBank}
              formatter={(v) => formatINR(v, false)}
              subtitle="UPI, Card, NEFT & deposits"
              icon={<Landmark className="h-4 w-4 text-sky-500" />}
              copyable
              delay={0.05}
            />
            <KPICard
              title="Credit Receivables"
              value={pos.outstandingReceivables}
              formatter={(v) => formatINR(v, false)}
              subtitle="Not physically collected"
              trend={{ label: `${state.customers.length} accts`, positive: true }}
              delay={0.1}
            />
            <KPICard
              title="Supplier Payables"
              value={pos.supplierPayables}
              formatter={(v) => formatINR(v, false)}
              subtitle="Outstanding IOCL/BPCL"
              trend={{ label: pos.supplierPayables > 0 ? 'Due' : 'Clear', positive: pos.supplierPayables === 0 }}
              delay={0.15}
            />
          </div>

          {/* Phenomenon-style Sales & Collection Overview Card with Stacked Pipeline Bar */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.15 }}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">Collections & Sales Overview</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Separated by payment mode — Credit & Chitti excluded from cash collected
                </p>
              </div>
              <Link
                to="/reports"
                className="flex items-center gap-1 text-xs font-medium text-orange-500 hover:underline"
              >
                Full Revenue Report <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-4 flex flex-wrap items-baseline gap-8">
              <div>
                <AnimatedNumber
                  value={totalCash + totalUPI + totalCard + totalCredit + totalChitti}
                  formatter={(v) => formatINR(v)}
                  className="tabular-nums text-3xl font-semibold tracking-tight text-[var(--text-primary)]"
                />
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">Total Shift Volume (All Modes)</p>
              </div>
              <div>
                <AnimatedNumber
                  value={totalCash + totalUPI + totalCard}
                  formatter={(v) => formatINR(v)}
                  className="tabular-nums text-3xl font-semibold tracking-tight text-emerald-500"
                />
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">Total Collected (Cash + Digital)</p>
              </div>
            </div>

            {/* Segment Legend */}
            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs">
              {pipelineSegments.map((seg) => (
                <div key={seg.label} className="flex items-center gap-2">
                  <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                    {formatINR(seg.amount, false)}
                  </span>
                  <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${seg.badge}`}>
                    {seg.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Multi-Segment Animated Bar */}
            <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              {pipelineSegments.map((seg) => (
                <motion.div
                  key={seg.label}
                  initial={{ width: 0 }}
                  animate={{ width: `${(seg.amount / totalPipeline) * 100}%` }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  style={{ backgroundColor: seg.color }}
                  title={`${seg.label}: ${formatINR(seg.amount)}`}
                  className="h-full border-r border-[var(--bg-surface)] last:border-r-0"
                />
              ))}
            </div>
          </motion.div>

          {/* Dual Charts Row (matching Inspiration #1) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.2 }}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
            >
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">Fuel Stock Position</h3>
                  <p className="text-xs text-[var(--text-muted)]">Expected tank stock (Litres)</p>
                </div>
                <Droplets className="h-4 w-4 text-sky-500" />
              </div>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stockChartData} barSize={36}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                      formatter={(val: number) => [formatLitres(val, 1), 'Stock']}
                    />
                    <Bar dataKey="litres" radius={[6, 6, 0, 0]}>
                      {stockChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.25 }}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
            >
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">Receivables & Payables</h3>
                  <p className="text-xs text-[var(--text-muted)]">Outstanding exposure by category</p>
                </div>
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </div>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={exposureChartData} barSize={36}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                      formatter={(val: number) => [formatINR(val, false), 'Amount']}
                    />
                    <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                      {exposureChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          </div>

          {/* Shift Cash Flow Chart (matching bottom chart in Inspiration #1) */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.3 }}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">Shift-wise Cash & Digital Flow</h3>
                <p className="text-xs text-[var(--text-muted)]">Cash vs Digital (UPI + Card) vs Credit across recent shifts</p>
              </div>
              <Fuel className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={shiftFlowData} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                    formatter={(val: number) => formatINR(val, false)}
                  />
                  <Bar dataKey="Cash" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Digital" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Credit" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </div>

        {/* Right Panel: Follow-up Today / Operational Queue (matching Inspiration #1) */}
        <motion.div
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, delay: 0.2 }}
          className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 xl:col-span-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Follow-up Today</h2>
              <p className="text-xs text-[var(--text-muted)]">Items needing manager or owner attention</p>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            {activeShift && (
              <Link
                to="/shifts"
                className="block rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 transition-all hover:border-orange-500/40 hover:bg-[var(--bg-subtle)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">{activeShift.shiftCode}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{activeShift.shiftType} Shift • In Progress</p>
                  </div>
                  <StatusBadge variant="open" label="Live" />
                </div>
                <p className="mt-2 tabular-nums text-sm font-semibold text-[var(--text-primary)]">
                  {formatINR(activeShift.payments.cash + activeShift.payments.upi + activeShift.payments.card, false)}
                  <span className="ml-1.5 text-[11px] font-normal text-[var(--text-muted)]">collected so far</span>
                </p>
              </Link>
            )}

            {pendingWithdrawals.map((w) => (
              <Link
                key={w.id}
                to="/cash-bank"
                className="block rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 transition-all hover:border-amber-500/40 hover:bg-[var(--bg-subtle)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">{w.recipient}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{w.purpose}</p>
                  </div>
                  <StatusBadge variant="pending" label="Approval" />
                </div>
                <p className="mt-2 tabular-nums text-sm font-semibold text-[var(--text-primary)]">
                  {formatINR(w.amount, false)}
                  <span className="ml-1.5 text-[11px] font-normal text-[var(--text-muted)]">via {w.sourceAccount}</span>
                </p>
              </Link>
            ))}

            {recon && (
              <Link
                to="/reconciliation"
                className="block rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 transition-all hover:border-rose-500/40 hover:bg-[var(--bg-subtle)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">Load-to-Load Audit</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{recon.periodLabel}</p>
                  </div>
                  <StatusBadge variant="investigating" label="Investigate" />
                </div>
                <p className="mt-2 text-xs text-[var(--text-secondary)]">
                  Cash variance:{' '}
                  <span className="tabular-nums font-semibold text-rose-500">
                    {formatINR((recon.actualCash ?? 0) - pos.expectedCash, false)}
                  </span>
                </p>
              </Link>
            )}

            {topDebtor && topDebtor.balance > 0 && (
              <Link
                to="/credit-book"
                className="block rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 transition-all hover:border-amber-500/40 hover:bg-[var(--bg-subtle)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">{topDebtor.name}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">Highest credit receivable</p>
                  </div>
                  <StatusBadge variant="overdue" label="Receivable" />
                </div>
                <p className="mt-2 tabular-nums text-sm font-semibold text-[var(--text-primary)]">
                  {formatINR(topDebtor.balance, false)}
                </p>
              </Link>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
