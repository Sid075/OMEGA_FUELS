import { useMemo, useState } from 'react';
import { Droplets, Gauge, Plus, Truck } from 'lucide-react';
import { computeFinancialPosition, usePumpStore } from '@/stores/pumpStore';
import { formatDateTime, formatINR, formatLitres } from '@/lib/utils';
import { KPICard } from '@/components/shared/KPICard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import type { FuelCode } from '@/types';

export function FuelStockPage() {
  const state = usePumpStore();
  const pos = useMemo(() => computeFinancialPosition(state), [state]);

  const [tab, setTab] = useState<'deliveries' | 'usage' | 'tanks'>('deliveries');

  // Delivery form
  const [supplierId, setSupplierId] = useState(state.suppliers[0]?.id ?? '');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [petrolL, setPetrolL] = useState('4000');
  const [dieselL, setDieselL] = useState('8000');
  const [paidAmt, setPaidAmt] = useState('');

  // Usage form
  const [usageFuel, setUsageFuel] = useState<FuelCode>('DIESEL');
  const [usageType, setUsageType] = useState<'generator' | 'test' | 'other'>('generator');
  const [usageLitres, setUsageLitres] = useState('');
  const [usageNotes, setUsageNotes] = useState('');

  // Tank dip form (optional)
  const [dipPetrol, setDipPetrol] = useState('');
  const [dipDiesel, setDipDiesel] = useState('');
  const [dipNotes, setDipNotes] = useState('');

  const handleDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    const pL = Number(petrolL) || 0;
    const dL = Number(dieselL) || 0;
    const totalVal = pL * 97.8 + dL * 84.9;
    state.recordDelivery({
      supplierId,
      invoiceNo: invoiceNo || `IOCL-${Date.now().toString().slice(-5)}`,
      deliveryDatetime: new Date().toISOString(),
      petrolLitres: pL,
      petrolRate: 97.8,
      dieselLitres: dL,
      dieselRate: 84.9,
      totalInvoiceValue: totalVal,
      amountPaid: Number(paidAmt) || 0,
      paymentMethod: Number(paidAmt) >= totalVal ? 'bank' : 'mixed',
    });
    setInvoiceNo('');
    setPaidAmt('');
  };

  const handleUsage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!usageLitres) return;
    state.recordFuelUsage({
      fuelCode: usageFuel,
      usageType,
      litres: Number(usageLitres),
      notes: usageNotes || `${usageType} usage`,
    });
    setUsageLitres('');
    setUsageNotes('');
  };

  const handleTankDip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dipPetrol && !dipDiesel) return;
    state.recordTankMeasurement({
      petrolMeasuredLitres: dipPetrol ? Number(dipPetrol) : null,
      dieselMeasuredLitres: dipDiesel ? Number(dipDiesel) : null,
      notes: dipNotes || 'Optional physical dip measurement',
    });
    setDipPetrol('');
    setDipDiesel('');
    setDipNotes('');
  };

  const latestDip = state.tankMeasurements[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Fuel Stock, Deliveries & Usage
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Opening + Deliveries − Sales − Internal Usage. Tank dip measurements are optional.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KPICard
          title="Expected Petrol Stock"
          value={pos.expectedPetrolStock}
          formatter={(v) => formatLitres(v, 1)}
          subtitle={
            latestDip?.petrolMeasuredLitres != null
              ? `Last dip: ${formatLitres(latestDip.petrolMeasuredLitres, 1)}`
              : 'No dip recorded yet'
          }
          icon={<Droplets className="h-4 w-4 text-sky-500" />}
        />
        <KPICard
          title="Expected Diesel Stock"
          value={pos.expectedDieselStock}
          formatter={(v) => formatLitres(v, 1)}
          subtitle={
            latestDip?.dieselMeasuredLitres != null
              ? `Last dip: ${formatLitres(latestDip.dieselMeasuredLitres, 1)}`
              : 'No dip recorded yet'
          }
          icon={<Droplets className="h-4 w-4 text-orange-500" />}
        />
        <KPICard
          title="Supplier Payables"
          value={pos.supplierPayables}
          formatter={(v) => formatINR(v, false)}
          subtitle="Outstanding after delivery payments"
          icon={<Truck className="h-4 w-4 text-rose-500" />}
        />
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-2 border-b border-[var(--border-subtle)] pb-2 text-xs font-medium">
        {[
          ['deliveries', 'Fuel Deliveries'],
          ['usage', 'Internal Usage (Test / DG)'],
          ['tanks', 'Optional Tank Measurements'],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k as typeof tab)}
            className={`rounded-lg px-3 py-1.5 transition-colors ${
              tab === k
                ? 'bg-orange-500 text-white'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'deliveries' && (
        <div className="space-y-5">
          <form
            onSubmit={handleDelivery}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Record Tanker Delivery</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              >
                {state.suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <input
                required
                placeholder="Invoice #"
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder="Petrol (L)"
                value={petrolL}
                onChange={(e) => setPetrolL(e.target.value)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
              />
              <input
                type="number"
                placeholder="Diesel (L)"
                value={dieselL}
                onChange={(e) => setDieselL(e.target.value)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
              />
              <input
                type="number"
                placeholder="Paid Now (₹)"
                value={paidAmt}
                onChange={(e) => setPaidAmt(e.target.value)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
              />
              <button
                type="submit"
                className="flex items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-xs font-medium text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add Load
              </button>
            </div>
          </form>

          <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Invoice & Date</th>
                  <th className="px-4 py-3 font-medium">Supplier</th>
                  <th className="px-4 py-3 font-medium text-right">Petrol</th>
                  <th className="px-4 py-3 font-medium text-right">Diesel</th>
                  <th className="px-4 py-3 font-medium text-right">Invoice Value</th>
                  <th className="px-4 py-3 font-medium text-right">Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {state.deliveries.map((d) => (
                  <tr key={d.id} className="hover:bg-[var(--bg-surface-hover)]">
                    <td className="px-4 py-3">
                      <p className="font-mono font-semibold text-[var(--text-primary)]">{d.invoiceNo}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">{formatDateTime(d.deliveryDatetime)}</p>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{d.supplierName}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-sky-500">{formatLitres(d.petrolLitres, 0)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-orange-500">{formatLitres(d.dieselLitres, 0)}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium">{formatINR(d.totalInvoiceValue, false)}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold text-emerald-500">
                      {formatINR(d.amountPaid, false)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'usage' && (
        <div className="space-y-5">
          <form
            onSubmit={handleUsage}
            className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:grid-cols-5"
          >
            <select
              value={usageFuel}
              onChange={(e) => setUsageFuel(e.target.value as FuelCode)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            >
              <option value="DIESEL">Diesel</option>
              <option value="PETROL">Petrol</option>
            </select>
            <select
              value={usageType}
              onChange={(e) => setUsageType(e.target.value as 'generator' | 'test' | 'other')}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            >
              <option value="generator">Generator Fuel</option>
              <option value="test">Test Fuel (Returned)</option>
              <option value="other">Other Internal Use</option>
            </select>
            <input
              type="number"
              step="0.1"
              required
              placeholder="Litres"
              value={usageLitres}
              onChange={(e) => setUsageLitres(e.target.value)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
            />
            <input
              placeholder="Notes"
              value={usageNotes}
              onChange={(e) => setUsageNotes(e.target.value)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <button type="submit" className="rounded-lg bg-orange-500 px-3 py-2 text-xs font-medium text-white">
              Log Usage
            </button>
          </form>

          <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Fuel</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium text-right">Litres</th>
                  <th className="px-4 py-3 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {state.fuelUsage.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 text-[var(--text-muted)]">{formatDateTime(u.createdAt)}</td>
                    <td className="px-4 py-3 font-medium">{u.fuelCode}</td>
                    <td className="px-4 py-3"><StatusBadge variant="info" label={u.usageType} /></td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold">{formatLitres(u.litres, 2)}</td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{u.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'tanks' && (
        <div className="space-y-5">
          <form
            onSubmit={handleTankDip}
            className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:grid-cols-4"
          >
            <input
              type="number"
              step="0.1"
              placeholder="Measured Petrol (L)"
              value={dipPetrol}
              onChange={(e) => setDipPetrol(e.target.value)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
            />
            <input
              type="number"
              step="0.1"
              placeholder="Measured Diesel (L)"
              value={dipDiesel}
              onChange={(e) => setDipDiesel(e.target.value)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
            />
            <input
              placeholder="Dipstick / ATG Notes"
              value={dipNotes}
              onChange={(e) => setDipNotes(e.target.value)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="flex items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-xs font-medium text-white"
            >
              <Gauge className="h-3.5 w-3.5" /> Save Dip Reading
            </button>
          </form>

          <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Measured At</th>
                  <th className="px-4 py-3 font-medium text-right">Petrol Dip</th>
                  <th className="px-4 py-3 font-medium text-right">Diesel Dip</th>
                  <th className="px-4 py-3 font-medium">Notes</th>
                  <th className="px-4 py-3 font-medium">Recorded By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {state.tankMeasurements.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3 text-[var(--text-muted)]">{formatDateTime(m.measuredAt)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-sky-500">
                      {m.petrolMeasuredLitres != null ? formatLitres(m.petrolMeasuredLitres, 1) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-orange-500">
                      {m.dieselMeasuredLitres != null ? formatLitres(m.dieselMeasuredLitres, 1) : '—'}
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{m.notes}</td>
                    <td className="px-4 py-3 text-[var(--text-muted)]">{m.recordedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
