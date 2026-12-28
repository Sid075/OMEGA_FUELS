import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  ChevronRight,
  Cloud,
  Download,
  FileSpreadsheet,
  Filter,
  Save,
} from 'lucide-react';
import { usePumpStore } from '@/stores/pumpStore';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  downloadCSV,
  formatDateDDMMYYYY,
  formatDateTime,
  formatINR,
  formatLitres,
} from '@/lib/utils';
import { KPICard } from '@/components/shared/KPICard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import type { SavedSalesReport } from '@/types';

export function ReportsPage() {
  const {
    shifts,
    nozzleReadings,
    otherProductSales,
    auditLog,
    savedReports,
    saveCustomSalesReport,
  } = usePumpStore();

  const [expandedShift, setExpandedShift] = useState<string | null>(shifts[0]?.id ?? null);
  const [groupFilter, setGroupFilter] = useState<'all' | 'open' | 'closed' | 'reconciled'>('all');

  // Custom Sales Report Builder state
  const todayStr = new Date().toISOString().slice(0, 10);
  const [reportName, setReportName] = useState('Custom Sales Report');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState(todayStr);
  const [fuelFilter, setFuelFilter] = useState<'all' | 'PETROL' | 'DIESEL' | 'OTHER'>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'cash' | 'upi' | 'card' | 'credit'>('all');
  const [slotFilter, setSlotFilter] = useState<'all' | 'Morning' | 'Evening' | 'Night'>('all');
  const [isSaving, setIsSaving] = useState(false);

  const applyPreset = (preset: 'today' | '7d' | 'month' | 'all') => {
    const now = new Date();
    const end = now.toISOString().slice(0, 10);
    if (preset === 'today') {
      setStartDate(end);
      setEndDate(end);
    } else if (preset === '7d') {
      const d = new Date(now);
      d.setDate(d.getDate() - 7);
      setStartDate(d.toISOString().slice(0, 10));
      setEndDate(end);
    } else if (preset === 'month') {
      setStartDate(`${end.slice(0, 7)}-01`);
      setEndDate(end);
    } else {
      setStartDate('2026-01-01');
      setEndDate(end);
    }
  };

  // Custom filtered shifts & itemized sales
  const customShifts = useMemo(() => {
    return shifts.filter((sh) => {
      if (sh.shiftDate < startDate || sh.shiftDate > endDate) return false;
      if (slotFilter !== 'all' && sh.shiftType !== slotFilter) return false;
      if (groupFilter !== 'all' && sh.status !== groupFilter) return false;
      return true;
    });
  }, [shifts, startDate, endDate, slotFilter, groupFilter]);

  const customShiftIds = useMemo(() => new Set(customShifts.map((s) => s.id)), [customShifts]);

  const customReadings = useMemo(() => {
    if (fuelFilter === 'OTHER') return [];
    return nozzleReadings.filter((r) => {
      if (!customShiftIds.has(r.shiftId)) return false;
      if (fuelFilter !== 'all' && r.fuelCode !== fuelFilter) return false;
      return true;
    });
  }, [nozzleReadings, customShiftIds, fuelFilter]);

  const customProductSales = useMemo(() => {
    if (fuelFilter === 'PETROL' || fuelFilter === 'DIESEL') return [];
    return otherProductSales.filter((p) => {
      if (!customShiftIds.has(p.shiftId)) return false;
      if (paymentFilter !== 'all' && p.paymentMethod !== paymentFilter) return false;
      return true;
    });
  }, [otherProductSales, customShiftIds, fuelFilter, paymentFilter]);

  const customMetrics = useMemo(() => {
    let petrolLitres = 0;
    let petrolSales = 0;
    let dieselLitres = 0;
    let dieselSales = 0;

    customReadings.forEach((r) => {
      const net = r.closingReading - r.openingReading - r.testLitres;
      const val = net * r.appliedPrice;
      if (r.fuelCode === 'PETROL') {
        petrolLitres += net;
        petrolSales += val;
      } else {
        dieselLitres += net;
        dieselSales += val;
      }
    });

    const totalFuelSales = petrolSales + dieselSales;
    const totalProductSales = customProductSales.reduce((s, p) => s + p.quantity * p.unitPrice, 0);

    // If paymentFilter is active and fuelFilter === 'all', also compute shift-level payment total
    const shiftPaymentRevenue = customShifts.reduce((sum, sh) => {
      if (paymentFilter === 'cash') return sum + sh.payments.cash;
      if (paymentFilter === 'upi') return sum + sh.payments.upi;
      if (paymentFilter === 'card') return sum + sh.payments.card;
      if (paymentFilter === 'credit') return sum + sh.payments.credit;
      return sum + sh.payments.cash + sh.payments.upi + sh.payments.card + sh.payments.credit;
    }, 0);

    const itemizedTotal = totalFuelSales + totalProductSales;
    const totalRevenue =
      fuelFilter === 'all' && paymentFilter !== 'all'
        ? shiftPaymentRevenue
        : itemizedTotal > 0
        ? itemizedTotal
        : shiftPaymentRevenue;

    return {
      petrolLitres,
      petrolSales,
      dieselLitres,
      dieselSales,
      totalFuelSales,
      totalProductSales,
      totalRevenue,
    };
  }, [customReadings, customProductSales, customShifts, fuelFilter, paymentFilter]);

  const handleDownloadCustomCSV = () => {
    const rows: (string | number)[][] = [];

    customShifts.forEach((sh) => {
      rows.push([
        'SHIFT_SUMMARY',
        sh.shiftDate,
        sh.shiftCode,
        sh.shiftType,
        `Cash:${sh.payments.cash} | UPI:${sh.payments.upi} | Card:${sh.payments.card} | Credit:${sh.payments.credit}`,
        '',
        '',
        sh.payments.cash + sh.payments.upi + sh.payments.card + sh.payments.credit,
      ]);
    });

    customReadings.forEach((r) => {
      const sh = shifts.find((s) => s.id === r.shiftId);
      const net = r.closingReading - r.openingReading - r.testLitres;
      rows.push([
        'FUEL_SALE',
        sh?.shiftDate ?? r.createdAt.slice(0, 10),
        sh?.shiftCode ?? '',
        r.nozzleCode,
        r.fuelCode,
        Number(net.toFixed(3)),
        r.appliedPrice,
        Number((net * r.appliedPrice).toFixed(2)),
      ]);
    });

    customProductSales.forEach((p) => {
      const sh = shifts.find((s) => s.id === p.shiftId);
      rows.push([
        'OTHER_PRODUCT',
        sh?.shiftDate ?? p.createdAt.slice(0, 10),
        sh?.shiftCode ?? '',
        p.paymentMethod.toUpperCase(),
        p.productName,
        p.quantity,
        p.unitPrice,
        Number((p.quantity * p.unitPrice).toFixed(2)),
      ]);
    });

    rows.push([]);
    rows.push(['TOTAL_PETROL_LITRES', '', '', '', '', Number(customMetrics.petrolLitres.toFixed(3)), '', Number(customMetrics.petrolSales.toFixed(2))]);
    rows.push(['TOTAL_DIESEL_LITRES', '', '', '', '', Number(customMetrics.dieselLitres.toFixed(3)), '', Number(customMetrics.dieselSales.toFixed(2))]);
    rows.push(['TOTAL_PRODUCT_SALES', '', '', '', '', '', '', Number(customMetrics.totalProductSales.toFixed(2))]);
    rows.push(['TOTAL_REPORT_REVENUE', '', '', '', '', '', '', Number(customMetrics.totalRevenue.toFixed(2))]);

    const safeName = reportName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom-sales';
    downloadCSV(
      `omega-${safeName}-${startDate}-to-${endDate}.csv`,
      ['Type', 'Date', 'Shift Code', 'Slot / Nozzle / Mode', 'Item / Breakdown', 'Qty / Litres', 'Rate (INR)', 'Amount (INR)'],
      rows
    );
  };

  const handleSaveCustomReport = async () => {
    setIsSaving(true);
    try {
      await saveCustomSalesReport({
        reportName: reportName.trim() || `Sales ${startDate} to ${endDate}`,
        startDate,
        endDate,
        fuelFilter,
        paymentFilter,
        shiftSlotFilter: slotFilter,
        totalPetrolLitres: customMetrics.petrolLitres,
        totalDieselLitres: customMetrics.dieselLitres,
        totalFuelSales: customMetrics.totalFuelSales,
        totalProductSales: customMetrics.totalProductSales,
        totalRevenue: customMetrics.totalRevenue,
        shiftsIncluded: customShifts.length,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadSavedReport = (rep: SavedSalesReport) => {
    setReportName(rep.reportName);
    setStartDate(rep.startDate);
    setEndDate(rep.endDate);
    setFuelFilter(rep.fuelFilter);
    setPaymentFilter(rep.paymentFilter);
    setSlotFilter(rep.shiftSlotFilter);
  };

  const filteredShifts = customShifts;
  const totalRevenue = filteredShifts.reduce(
    (sum, sh) => sum + sh.payments.cash + sh.payments.upi + sh.payments.card + sh.payments.credit,
    0
  );
  const avgShift = filteredShifts.length > 0 ? totalRevenue / filteredShifts.length : 0;

  const barColors = ['#0ea5e9', '#f59e0b', '#ef4444', '#10b981', '#e4e4e7'];
  const maxShiftRev = Math.max(
    1,
    ...filteredShifts.map((s) => s.payments.cash + s.payments.upi + s.payments.card + s.payments.credit)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Custom Sales & Revenue Reports
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Build custom date-range sales reports, download CSV, and save to Supabase
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            variant={isSupabaseConfigured ? 'approved' : 'info'}
            label={isSupabaseConfigured ? 'Supabase Connected' : 'Local Mode (Supabase Ready)'}
          />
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
        </div>
      </div>

      {/* Custom Sales Report Builder */}
      <div className="card-surface rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-orange-500" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Custom Sales Report Builder</h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {[
              ['today', 'Today'],
              ['7d', 'Last 7 Days'],
              ['month', 'This Month'],
              ['all', 'All Time'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key as 'today' | '7d' | 'month' | 'all')}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Report Name</label>
            <input
              value={reportName}
              onChange={(e) => setReportName(e.target.value)}
              placeholder="e.g. Monthly Diesel & Cash Sales"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)]">
              <Calendar className="h-3 w-3" /> From Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)]">
              <Calendar className="h-3 w-3" /> To Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Fuel / Category</label>
            <select
              value={fuelFilter}
              onChange={(e) => setFuelFilter(e.target.value as typeof fuelFilter)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            >
              <option value="all">All Sales</option>
              <option value="PETROL">Petrol Only</option>
              <option value="DIESEL">Diesel Only</option>
              <option value="OTHER">Other Products Only</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Payment & Slot</label>
            <div className="flex gap-1.5">
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value as typeof paymentFilter)}
                className="w-1/2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-2 text-xs"
              >
                <option value="all">All Pay</option>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="credit">Credit</option>
              </select>
              <select
                value={slotFilter}
                onChange={(e) => setSlotFilter(e.target.value as typeof slotFilter)}
                className="w-1/2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-2 text-xs"
              >
                <option value="all">All Slots</option>
                <option value="Morning">Morning</option>
                <option value="Evening">Evening</option>
                <option value="Night">Night</option>
              </select>
            </div>
          </div>
        </div>

        {/* Custom Report Live Summary Strip */}
        <div className="grid grid-cols-2 gap-3 rounded-lg bg-[var(--bg-canvas)] p-3.5 text-xs sm:grid-cols-4">
          <div>
            <p className="text-[11px] text-[var(--text-muted)]">Petrol Sold</p>
            <p className="mt-0.5 tabular-nums font-semibold text-sky-500">
              {formatLitres(customMetrics.petrolLitres, 1)} ({formatINR(customMetrics.petrolSales, false)})
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-muted)]">Diesel Sold</p>
            <p className="mt-0.5 tabular-nums font-semibold text-orange-500">
              {formatLitres(customMetrics.dieselLitres, 1)} ({formatINR(customMetrics.dieselSales, false)})
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-muted)]">Other Products</p>
            <p className="mt-0.5 tabular-nums font-semibold text-[var(--text-primary)]">
              {formatINR(customMetrics.totalProductSales)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-muted)]">Filtered Revenue ({customShifts.length} shifts)</p>
            <p className="mt-0.5 tabular-nums font-semibold text-emerald-500">
              {formatINR(customMetrics.totalRevenue)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleSaveCustomReport}
            disabled={isSaving}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
          >
            <Cloud className="h-3.5 w-3.5 text-sky-500" />
            {isSaving ? 'Saving...' : 'Save Report to Supabase'}
          </button>
          <button
            type="button"
            onClick={handleDownloadCustomCSV}
            className="flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-medium text-white shadow-sm"
          >
            <Download className="h-3.5 w-3.5" />
            Download Custom Sales Report (.csv)
          </button>
        </div>
      </div>

      {/* Saved Custom Reports List */}
      {savedReports.length > 0 && (
        <div className="card-surface rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Save className="h-4 w-4 text-emerald-500" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Saved Custom Sales Reports</h2>
          </div>
          <div className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)]">
            {savedReports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
              >
                <div>
                  <p className="font-medium text-[var(--text-primary)]">{rep.reportName}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {formatDateDDMMYYYY(rep.startDate)} → {formatDateDDMMYYYY(rep.endDate)} •{' '}
                    {rep.shiftsIncluded} shifts • Saved {formatDateTime(rep.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="tabular-nums font-semibold text-emerald-500">
                    {formatINR(rep.totalRevenue)}
                  </span>
                  <StatusBadge
                    variant={rep.syncedToSupabase ? 'approved' : 'info'}
                    label={rep.syncedToSupabase ? 'Supabase' : 'Local'}
                  />
                  <button
                    type="button"
                    onClick={() => handleLoadSavedReport(rep)}
                    className="rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] font-medium hover:bg-[var(--bg-subtle)]"
                  >
                    Load
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top 4 Summary Cards (Phenomenon Inspiration #2) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Revenue (Filtered Shifts)"
          value={totalRevenue}
          formatter={(v) => formatINR(v)}
          copyable
        />
        <KPICard title="Shifts" value={filteredShifts.length} formatter={(v) => String(Math.round(v))} />
        <KPICard title="Nozzle Readings" value={customReadings.length} formatter={(v) => String(Math.round(v))} />
        <KPICard title="Avg Shift Revenue" value={avgShift} formatter={(v) => formatINR(v)} copyable />
      </div>

      {/* Horizontal Colored Bars (Phenomenon Inspiration #2) */}
      <div className="card-surface rounded-xl p-5">
        <h2 className="mb-4 text-sm font-semibold text-[var(--text-primary)]">Top Shifts by Revenue (INR)</h2>
        {filteredShifts.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No shifts match the selected custom filters.</p>
        ) : (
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
                      transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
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
        )}
      </div>

      {/* Expandable Nested Table (Phenomenon Inspiration #2) */}
      <div className="card-surface overflow-hidden rounded-xl">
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
            const readings = customReadings.filter((r) => r.shiftId === sh.id);
            const prods = customProductSales.filter((p) => p.shiftId === sh.id);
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
      <div className="card-surface rounded-xl p-5">
        <h3 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">Recent Financial Audit Trail</h3>
        {auditLog.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No audit events recorded yet.</p>
        ) : (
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
        )}
      </div>
    </div>
  );
}
