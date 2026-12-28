import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Download, Filter } from 'lucide-react';
import { usePumpStore } from '@/stores/pumpStore';
import { downloadCSV, formatDateDDMMYYYY, formatDateTime, formatINR } from '@/lib/utils';
import { KPICard } from '@/components/shared/KPICard';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function ReportsPage() {
  const { shifts, nozzleReadings, otherProductSales, auditLog } = usePumpStore();
  const [expandedShift, setExpandedShift] = useState<string | null>(shifts[0]?.id ?? null);
  const [groupFilter, setGroupFilter] = useState<'all' | 'open' | 'closed' | 'reconciled'>('all');

  const filteredShifts =
    groupFilter === 'all' ? shifts : shifts.filter((s) => s.status === groupFilter);

  const totalRevenue = filteredShifts.reduce(
    (sum, sh) => sum + sh.payments.cash + sh.payments.upi + sh.payments.card + sh.payments.credit,
    0
  );
  const avgShift = filteredShifts.length > 0 ? totalRevenue / filteredShifts.length : 0;

  // Horizontal colored bars matching Phenomenon Inspiration #2 ("Top shifts by revenue")
  const barColors = ['#0ea5e9', '#f59e0b', '#ef4444', '#10b981', '#e4e4e7'];
  const maxShiftRev = Math.max(
    1,
    ...filteredShifts.map((s) => s.payments.cash + s.payments.upi + s.payments.card + s.payments.credit)
  );

  const handleExportCSV = () => {
    downloadCSV(
      `omega-fuels-revenue-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Shift Code', 'Date', 'Slot', 'Cash', 'UPI', 'Card', 'Credit', 'Chitti', 'Status'],
      filteredShifts.map((s) => [
        s.shiftCode,
        s.shiftDate,
        s.shiftType,
        s.payments.cash,
        s.payments.upi,
        s.payments.card,
        s.payments.credit,
        s.payments.chitti,
        s.status,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">Revenue Report</h1>
          <p className="text-xs text-[var(--text-muted)]">
            Shift-wise sales, payment splits & expandable nozzle/product drill-down
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs">
            <Filter className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value as typeof groupFilter)}
              className="bg-transparent text-xs text-[var(--text-primary)] outline-none"
            >
              <option value="all">Status: All Shifts</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
              <option value="reconciled">Reconciled</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* Top 4 Summary Cards (Phenomenon Inspiration #2) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Revenue (Selected Shifts)"
          value={totalRevenue}
          formatter={(v) => formatINR(v)}
          trend={{ label: '+12.4%', positive: true }}
          copyable
        />
        <KPICard title="Shifts" value={filteredShifts.length} formatter={(v) => String(Math.round(v))} />
        <KPICard title="Nozzle Readings" value={nozzleReadings.length} formatter={(v) => String(Math.round(v))} />
        <KPICard title="Avg Shift Revenue" value={avgShift} formatter={(v) => formatINR(v)} copyable />
      </div>

      {/* Horizontal Colored Bars (Phenomenon Inspiration #2) */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h2 className="mb-4 text-sm font-semibold text-[var(--text-primary)]">Top Shifts by Revenue (INR)</h2>
        <div className="space-y-3">
          {filteredShifts.slice(0, 5).map((sh, idx) => {
            const rev = sh.payments.cash + sh.payments.upi + sh.payments.card + sh.payments.credit;
            const pct = (rev / maxShiftRev) * 100;
            return (
              <div key={sh.id} className="grid grid-cols-12 items-center gap-3 text-xs">
                <span className="col-span-3 truncate font-mono text-[var(--text-secondary)] sm:col-span-2">
                  {sh.shiftCode}
                </span>
                <div className="col-span-6 h-2.5 overflow-hidden rounded-full bg-[var(--bg-subtle)] sm:col-span-8">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.65, delay: idx * 0.06 }}
                    style={{ backgroundColor: barColors[idx % barColors.length] }}
                    className="h-full rounded-full"
                  />
                </div>
                <span className="col-span-3 text-right tabular-nums font-semibold text-[var(--text-primary)] sm:col-span-2">
                  {formatINR(rev, false)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Expandable Nested Table (Phenomenon Inspiration #2) */}
      <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="grid grid-cols-12 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-xs font-medium text-[var(--text-muted)]">
          <div className="col-span-5">Shift</div>
          <div className="col-span-2 text-right">Readings</div>
          <div className="col-span-2 text-right">Share</div>
          <div className="col-span-3 text-right">Amount</div>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {filteredShifts.map((sh) => {
            const rev = sh.payments.cash + sh.payments.upi + sh.payments.card + sh.payments.credit;
            const share = totalRevenue > 0 ? (rev / totalRevenue) * 100 : 0;
            const readings = nozzleReadings.filter((r) => r.shiftId === sh.id);
            const prods = otherProductSales.filter((p) => p.shiftId === sh.id);
            const isOpen = expandedShift === sh.id;

            return (
              <div key={sh.id}>
                <button
                  type="button"
                  onClick={() => setExpandedShift(isOpen ? null : sh.id)}
                  className="grid w-full grid-cols-12 items-center px-4 py-3.5 text-left text-xs hover:bg-[var(--bg-surface-hover)]"
                >
                  <div className="col-span-5 flex items-center gap-2.5">
                    <ChevronRight className={`h-4 w-4 text-[var(--text-muted)] transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                    <div>
                      <span className="font-mono font-semibold text-[var(--text-primary)]">{sh.shiftCode}</span>
                      <span className="ml-2 text-[11px] text-[var(--text-muted)]">
                        {formatDateDDMMYYYY(sh.shiftDate)} • {sh.shiftType}
                      </span>
                    </div>
                  </div>
                  <div className="col-span-2 text-right tabular-nums text-[var(--text-secondary)]">
                    {readings.length + prods.length}
                  </div>
                  <div className="col-span-2 text-right tabular-nums text-[var(--text-muted)]">{share.toFixed(1)}%</div>
                  <div className="col-span-3 text-right tabular-nums font-semibold text-[var(--text-primary)]">
                    {formatINR(rev)}
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                      className="overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-10 py-3 space-y-2"
                    >
                      {readings.length === 0 && prods.length === 0 ? (
                        <p className="text-xs text-[var(--text-muted)]">No individual readings logged yet for this shift.</p>
                      ) : (
                        <>
                          {readings.map((r) => {
                            const net = r.closingReading - r.openingReading - r.testLitres;
                            return (
                              <div
                                key={r.id}
                                className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs"
                              >
                                <span className="font-mono font-medium">{r.nozzleCode} ({r.fuelCode})</span>
                                <span className="text-[var(--text-muted)]">
                                  {net.toFixed(1)} L @ ₹{r.appliedPrice.toFixed(2)}
                                </span>
                                <StatusBadge variant="paid" label="Recorded" />
                                <span className="tabular-nums font-semibold">{formatINR(net * r.appliedPrice)}</span>
                              </div>
                            );
                          })}
                          {prods.map((p) => (
                            <div
                              key={p.id}
                              className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs"
                            >
                              <span className="font-medium">{p.productName}</span>
                              <span className="text-[var(--text-muted)]">{p.quantity} × ₹{p.unitPrice}</span>
                              <StatusBadge variant="info" label={p.paymentMethod.toUpperCase()} />
                              <span className="tabular-nums font-semibold">{formatINR(p.quantity * p.unitPrice)}</span>
                            </div>
                          ))}
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>

      {/* Audit Trail Preview */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h3 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">Recent Financial Audit Trail</h3>
        <div className="space-y-2">
          {auditLog.slice(0, 6).map((a) => (
            <div
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2">
                <StatusBadge variant={a.action === 'SOFT_DELETE' ? 'flagged' : 'info'} label={a.action} />
                <span className="text-[var(--text-primary)]">{a.summary}</span>
              </div>
              <span className="text-[11px] text-[var(--text-muted)]">
                {a.performedBy} • {formatDateTime(a.performedAt)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
