import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Scale, ShieldAlert } from 'lucide-react';
import { computeFinancialPosition, usePumpStore } from '@/stores/pumpStore';
import { formatDateTime, formatINR, formatLitres } from '@/lib/utils';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function ReconciliationPage() {
  const state = usePumpStore();
  const pos = useMemo(() => computeFinancialPosition(state), [state]);
  const period = state.reconciliationPeriods[0];

  const [actualCash, setActualCash] = useState(String(period?.actualCash ?? Math.round(pos.expectedCash)));
  const [actualBank, setActualBank] = useState(String(period?.actualBank ?? Math.round(pos.expectedBank)));
  const [actualPetrol, setActualPetrol] = useState(String(period?.actualPetrolLitres ?? Math.round(pos.expectedPetrolStock)));
  const [actualDiesel, setActualDiesel] = useState(String(period?.actualDieselLitres ?? Math.round(pos.expectedDieselStock)));
  const [notes, setNotes] = useState(period?.notes ?? '');

  const cashDiff = (Number(actualCash) || 0) - pos.expectedCash;
  const bankDiff = (Number(actualBank) || 0) - pos.expectedBank;
  const petrolDiff = (Number(actualPetrol) || 0) - pos.expectedPetrolStock;
  const dieselDiff = (Number(actualDiesel) || 0) - pos.expectedDieselStock;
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

  // The 6 explicit shortage investigation buckets from Section 4.11
  const sixBuckets = [
    {
      num: '1',
      title: 'Physical Cash Difference',
      expected: formatINR(pos.expectedCash),
      actual: formatINR(Number(actualCash) || 0),
      diff: cashDiff,
      diffFormatted: formatINR(cashDiff),
      note: 'Actual safe cash minus expected cash',
    },
    {
      num: '2',
      title: 'Bank Balance Difference',
      expected: formatINR(pos.expectedBank),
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
      expected: `${formatLitres(pos.expectedPetrolStock, 0)} / ${formatLitres(pos.expectedDieselStock, 0)}`,
      actual: `${formatLitres(Number(actualPetrol) || 0, 0)} / ${formatLitres(Number(actualDiesel) || 0, 0)}`,
      diff: petrolDiff + dieselDiff,
      diffFormatted: `${petrolDiff >= 0 ? '+' : ''}${petrolDiff.toFixed(1)}L P / ${dieselDiff >= 0 ? '+' : ''}${dieselDiff.toFixed(1)}L D`,
      note: 'Flagged for investigation — not auto-labeled as theft',
    },
    {
      num: '6',
      title: 'Unexplained Financial Difference',
      expected: formatINR(pos.expectedCash + pos.expectedBank),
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
        {period && <StatusBadge variant={period.status} />}
      </div>

      {/* 6-Bucket Shortage Investigation Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {sixBuckets.map((b, i) => {
          const isZero = Math.abs(b.diff) < 1;
          return (
            <motion.div
              key={b.num}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
            >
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
            </motion.div>
          );
        })}
      </div>

      {/* Submit Actuals Form */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-orange-500" />
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Enter Actual Physical & Bank Measurements
          </h2>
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
            Save & Mark Investigating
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
    </div>
  );
}
