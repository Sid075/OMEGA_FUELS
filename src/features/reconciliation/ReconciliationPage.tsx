import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Calendar, CheckCircle2, Plus, Scale, ShieldAlert } from 'lucide-react';
import { computeFinancialPosition, usePumpStore } from '@/stores/pumpStore';
import { formatDateDDMMYYYY, formatDateTime, formatINR, formatLitres } from '@/lib/utils';
import { StatusBadge } from '@/components/shared/StatusBadge';

type Timeframe = 'weekly' | 'monthly' | 'yearly';

export function ReconciliationPage() {
  const state = usePumpStore();
  const pos = useMemo(() => computeFinancialPosition(state), [state]);

  const [timeframe, setTimeframe] = useState<Timeframe>('weekly');
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(
    state.reconciliationPeriods[0]?.id ?? ''
  );
  const period =
    state.reconciliationPeriods.find((p) => p.id === selectedPeriodId) ??
    state.reconciliationPeriods[0];

  const [showNewPeriod, setShowNewPeriod] = useState(false);
  const [newPeriodLabel, setNewPeriodLabel] = useState('');

  const [actualCash, setActualCash] = useState('');
  const [actualBank, setActualBank] = useState('');
  const [actualPetrol, setActualPetrol] = useState('');
  const [actualDiesel, setActualDiesel] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!period) return;
    setActualCash(String(period.actualCash ?? Math.round(pos.expectedCash)));
    setActualBank(String(period.actualBank ?? Math.round(pos.expectedBank)));
    setActualPetrol(String(period.actualPetrolLitres ?? Math.round(pos.expectedPetrolStock)));
    setActualDiesel(String(period.actualDieselLitres ?? Math.round(pos.expectedDieselStock)));
    setNotes(period.notes ?? '');
  }, [period?.id]);

  const isCurrentActive = period?.id === state.reconciliationPeriods[0]?.id;
  const expectedCashForPeriod = isCurrentActive ? pos.expectedCash : period?.openingCash ?? 0;
  const expectedBankForPeriod = isCurrentActive ? pos.expectedBank : period?.openingBank ?? 0;
  const expectedPetrolForPeriod = isCurrentActive
    ? pos.expectedPetrolStock
    : period?.openingPetrolLitres ?? 0;
  const expectedDieselForPeriod = isCurrentActive
    ? pos.expectedDieselStock
    : period?.openingDieselLitres ?? 0;

  const cashDiff = (Number(actualCash) || 0) - expectedCashForPeriod;
  const bankDiff = (Number(actualBank) || 0) - expectedBankForPeriod;
  const petrolDiff = (Number(actualPetrol) || 0) - expectedPetrolForPeriod;
  const dieselDiff = (Number(actualDiesel) || 0) - expectedDieselForPeriod;
  const unexplainedFinancialDiff = cashDiff + bankDiff;

  const handleSave = (closePeriod: boolean) => {
    if (!period) return;
    state.submitReconciliationActuals({
      periodId: period.id,
      actualCash: Number(actualCash) || 0,
      actualBank: Number(actualBank) || 0,
      actualPetrolLitres: Number(actualPetrol) || 0,
      actualDieselLitres: Number(actualDiesel) || 0,
      notes,
      closePeriod,
    });
  };

  const handleCreatePeriod = (e: React.FormEvent) => {
    e.preventDefault();
    const id = state.createReconciliationPeriod(newPeriodLabel);
    setSelectedPeriodId(id);
    setNewPeriodLabel('');
    setShowNewPeriod(false);
  };

  // Periodic aggregation for Weekly / Monthly / Yearly views
  const periodicChartData = useMemo(() => {
    const periods = [...state.reconciliationPeriods].reverse();
    if (timeframe === 'weekly') {
      return periods.map((p) => ({
        label: p.periodLabel.split('(')[0].trim().slice(0, 16),
        Cash: p.actualCash ?? p.openingCash,
        Bank: p.actualBank ?? p.openingBank,
        Petrol: p.actualPetrolLitres ?? p.openingPetrolLitres,
        Diesel: p.actualDieselLitres ?? p.openingDieselLitres,
      }));
    }
    if (timeframe === 'monthly') {
      const byMonth = new Map<
        string,
        { label: string; Cash: number; Bank: number; Petrol: number; Diesel: number }
      >();
      periods.forEach((p) => {
        const d = new Date(p.openedAt);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
        byMonth.set(key, {
          label,
          Cash: p.actualCash ?? p.openingCash,
          Bank: p.actualBank ?? p.openingBank,
          Petrol: p.actualPetrolLitres ?? p.openingPetrolLitres,
          Diesel: p.actualDieselLitres ?? p.openingDieselLitres,
        });
      });
      return Array.from(byMonth.values());
    }
    // Yearly aggregation
    const byYear = new Map<
      string,
      { label: string; Cash: number; Bank: number; Petrol: number; Diesel: number }
    >();
    periods.forEach((p) => {
      const yr = String(new Date(p.openedAt).getFullYear());
      byYear.set(yr, {
        label: `FY ${yr}`,
        Cash: p.actualCash ?? p.openingCash,
        Bank: p.actualBank ?? p.openingBank,
        Petrol: p.actualPetrolLitres ?? p.openingPetrolLitres,
        Diesel: p.actualDieselLitres ?? p.openingDieselLitres,
      });
    });
    return Array.from(byYear.values());
  }, [state.reconciliationPeriods, timeframe]);

  const filteredHistory = useMemo(() => {
    const now = Date.now();
    return state.reconciliationPeriods.filter((p) => {
      const ageDays = (now - new Date(p.openedAt).getTime()) / (1000 * 60 * 60 * 24);
      if (timeframe === 'weekly') return ageDays <= 45 || p.status !== 'closed';
      if (timeframe === 'monthly') return ageDays <= 365;
      return true;
    });
  }, [state.reconciliationPeriods, timeframe]);

  // The 6 explicit shortage investigation buckets from Section 4.11
  const sixBuckets = [
    {
      num: '1',
      title: 'Physical Cash Difference',
      expected: formatINR(expectedCashForPeriod),
      actual: formatINR(Number(actualCash) || 0),
      diff: cashDiff,
      diffFormatted: formatINR(cashDiff),
      note: 'Actual safe cash minus expected cash',
    },
    {
      num: '2',
      title: 'Bank Balance Difference',
      expected: formatINR(expectedBankForPeriod),
      actual: formatINR(Number(actualBank) || 0),
      diff: bankDiff,
      diffFormatted: formatINR(bankDiff),
      note: 'Bank statement minus expected digital & deposits',
    },
    {
      num: '3',
      title: 'Outstanding Customer Credit',
      expected: formatINR(pos.outstandingReceivables),
      actual: 'Receivable',
      diff: 0,
      diffFormatted: formatINR(pos.outstandingReceivables),
      note: 'Owed by customers (not physical cash)',
      neutral: true,
    },
    {
      num: '4',
      title: 'Supplier Payable',
      expected: formatINR(pos.supplierPayables),
      actual: 'Payable',
      diff: 0,
      diffFormatted: formatINR(pos.supplierPayables),
      note: 'Owed to IOCL / BPCL for deliveries',
      neutral: true,
    },
    {
      num: '5',
      title: 'Fuel Stock Discrepancy (Petrol / Diesel)',
      expected: `${formatLitres(expectedPetrolForPeriod, 0)} / ${formatLitres(expectedDieselForPeriod, 0)}`,
      actual: `${formatLitres(Number(actualPetrol) || 0, 0)} / ${formatLitres(Number(actualDiesel) || 0, 0)}`,
      diff: petrolDiff + dieselDiff,
      diffFormatted: `${petrolDiff >= 0 ? '+' : ''}${petrolDiff.toFixed(1)}L P / ${dieselDiff >= 0 ? '+' : ''}${dieselDiff.toFixed(1)}L D`,
      note: 'Flagged for investigation — not auto-labeled as theft',
    },
    {
      num: '6',
      title: 'Unexplained Financial Difference',
      expected: formatINR(expectedCashForPeriod + expectedBankForPeriod),
      actual: formatINR((Number(actualCash) || 0) + (Number(actualBank) || 0)),
      diff: unexplainedFinancialDiff,
      diffFormatted: formatINR(unexplainedFinancialDiff),
      note: 'Combined cash + bank variance requiring review',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Load-to-Load Reconciliation & Financial Audit
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            {period?.periodLabel} • Opened {period ? formatDateTime(period.openedAt) : '—'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Weekly / Monthly / Yearly Switcher */}
          <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs">
            <Calendar className="ml-2 mr-1 h-3.5 w-3.5 text-[var(--text-muted)]" />
            {(['weekly', 'monthly', 'yearly'] as Timeframe[]).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`rounded-md px-2.5 py-1 font-medium capitalize transition-colors ${
                  timeframe === tf
                    ? 'bg-orange-500 text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowNewPeriod((v) => !v)}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Plus className="h-3.5 w-3.5 text-orange-500" />
            New Audit Period
          </button>

          {period && <StatusBadge variant={period.status} />}
        </div>
      </div>

      {showNewPeriod && (
        <form
          onSubmit={handleCreatePeriod}
          className="card-surface flex flex-wrap items-center gap-3 rounded-xl p-4"
        >
          <input
            required
            placeholder="Period label (e.g. Week 49 Audit or Dec Month-End)"
            value={newPeriodLabel}
            onChange={(e) => setNewPeriodLabel(e.target.value)}
            className="min-w-[240px] flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-medium text-white"
          >
            Start Period
          </button>
        </form>
      )}

      {/* 6-Bucket Shortage Investigation Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {sixBuckets.map((b) => {
          const isZero = Math.abs(b.diff) < 1;
          return (
            <div key={b.num} className="card-surface rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  #{b.num} • {b.title}
                </span>
                {b.neutral ? (
                  <Scale className="h-4 w-4 text-sky-500" />
                ) : isZero ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-rose-500" />
                )}
              </div>

              <p
                className={`mt-2.5 tabular-nums text-xl font-semibold ${
                  b.neutral
                    ? 'text-[var(--text-primary)]'
                    : isZero
                    ? 'text-emerald-500'
                    : 'text-rose-500'
                }`}
              >
                {b.diffFormatted}
              </p>

              <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span>Exp: {b.expected}</span>
                <span>Act: {b.actual}</span>
              </div>
              <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">{b.note}</p>
            </div>
          );
        })}
      </div>

      {/* Periodic Update Form */}
      <div className="card-surface rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-orange-500" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Update Actual Physical & Bank Measurements ({period?.periodLabel})
            </h2>
          </div>
          <span className="text-[11px] text-[var(--text-muted)]">
            Update periodically as cash, bank, and dip readings are verified
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Actual Safe Cash (₹)</label>
            <input
              type="number"
              value={actualCash}
              onChange={(e) => setActualCash(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Actual Bank Balance (₹)</label>
            <input
              type="number"
              value={actualBank}
              onChange={(e) => setActualBank(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Measured Petrol (L)</label>
            <input
              type="number"
              value={actualPetrol}
              onChange={(e) => setActualPetrol(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Measured Diesel (L)</label>
            <input
              type="number"
              value={actualDiesel}
              onChange={(e) => setActualDiesel(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Investigation Notes</label>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Document supporting observations without guessing causes..."
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => handleSave(false)}
            className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            Update & Keep Open
          </button>
          <button
            type="button"
            onClick={() => handleSave(true)}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white"
          >
            Finalize & Close Period
          </button>
        </div>
      </div>

      {/* Weekly / Monthly / Yearly Chart + History */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="card-surface rounded-xl p-5 lg:col-span-5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] capitalize">
            {timeframe} Cash & Bank Trend
          </h3>
          <p className="mb-3 text-xs text-[var(--text-muted)]">
            Closing balances across {timeframe} audit checkpoints
          </p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={periodicChartData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`}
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
                <Bar dataKey="Bank" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface overflow-hidden rounded-xl lg:col-span-7">
          <div className="border-b border-[var(--border-subtle)] px-5 py-3.5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] capitalize">
              {timeframe} Reconciliation Log (Click to View / Update)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Period</th>
                  <th className="px-4 py-3 font-medium text-right">Cash</th>
                  <th className="px-4 py-3 font-medium text-right">Bank</th>
                  <th className="px-4 py-3 font-medium text-right">Petrol / Diesel</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredHistory.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedPeriodId(p.id)}
                    className={`cursor-pointer transition-colors hover:bg-[var(--bg-surface-hover)] ${
                      p.id === period?.id ? 'bg-orange-500/8' : ''
                    }`}
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--text-primary)]">{p.periodLabel}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">{formatDateDDMMYYYY(p.openedAt)}</p>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-emerald-500">
                      {formatINR(p.actualCash ?? p.openingCash, false)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-sky-500">
                      {formatINR(p.actualBank ?? p.openingBank, false)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-[var(--text-secondary)]">
                      {Math.round(p.actualPetrolLitres ?? p.openingPetrolLitres)}L /{' '}
                      {Math.round(p.actualDieselLitres ?? p.openingDieselLitres)}L
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge variant={p.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
