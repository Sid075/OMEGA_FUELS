import { useState } from 'react';
import { motion } from 'framer-motion';
import { Fuel, Lock, Plus, TrendingUp } from 'lucide-react';
import { getLatestPrice, usePumpStore } from '@/stores/pumpStore';
import { formatDateTime, formatINR, formatLitres } from '@/lib/utils';
import { StatusBadge } from '@/components/shared/StatusBadge';
import type { FuelCode } from '@/types';

export function FuelSalesPage() {
  const {
    currentUser,
    nozzles,
    nozzleReadings,
    fuelPrices,
    shifts,
    addNozzleReading,
    updateFuelPrice,
  } = usePumpStore();

  const openShift = shifts.find((s) => s.status === 'open') ?? shifts[0];
  const [selectedNozzle, setSelectedNozzle] = useState(nozzles[0]?.id ?? '');
  const [closingMeter, setClosingMeter] = useState('');
  const [testLitres, setTestLitres] = useState('0');

  const [newFuelCode, setNewFuelCode] = useState<FuelCode>('PETROL');
  const [newPrice, setNewPrice] = useState('');

  const petrolPrice = getLatestPrice(fuelPrices, 'PETROL');
  const dieselPrice = getLatestPrice(fuelPrices, 'DIESEL');

  const activeNozzle = nozzles.find((n) => n.id === selectedNozzle);

  const handleAddReading = (e: React.FormEvent) => {
    e.preventDefault();
    if (!openShift || !activeNozzle) return;
    addNozzleReading({
      shiftId: openShift.id,
      nozzleId: activeNozzle.id,
      closingReading: Number(closingMeter),
      testLitres: Number(testLitres) || 0,
    });
    setClosingMeter('');
    setTestLitres('0');
  };

  const handlePriceUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(newPrice);
    if (val <= 0) return;
    updateFuelPrice(newFuelCode, val);
    setNewPrice('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Fuel Sales & Price Management
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Nozzle meter readings & immutable historical fuel pricing
          </p>
        </div>
      </div>

      {/* Price Cards + Update Form */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Current Petrol Rate</span>
            <Fuel className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 tabular-nums text-3xl font-semibold text-[var(--text-primary)]">
            ₹{petrolPrice.toFixed(2)}
            <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">/ Litre</span>
          </p>
          <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
            Applies to new readings only; historical shifts stay locked.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Current Diesel Rate</span>
            <Fuel className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-2 tabular-nums text-3xl font-semibold text-[var(--text-primary)]">
            ₹{dieselPrice.toFixed(2)}
            <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">/ Litre</span>
          </p>
          <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
            Applies to new readings only; historical shifts stay locked.
          </p>
        </div>

        {/* Admin Price Update */}
        <form
          onSubmit={handlePriceUpdate}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-primary)]">Update Selling Price</span>
            {currentUser?.role !== 'admin' ? (
              <span className="flex items-center gap-1 text-[11px] text-amber-500">
                <Lock className="h-3 w-3" /> Admin Only
              </span>
            ) : (
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            )}
          </div>
          <div className="flex gap-2">
            <select
              value={newFuelCode}
              onChange={(e) => setNewFuelCode(e.target.value as FuelCode)}
              disabled={currentUser?.role !== 'admin'}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
            >
              <option value="PETROL">Petrol</option>
              <option value="DIESEL">Diesel</option>
            </select>
            <input
              type="number"
              step="0.01"
              placeholder="New ₹/L"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              disabled={currentUser?.role !== 'admin'}
              className="min-w-0 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              disabled={currentUser?.role !== 'admin' || !newPrice}
              className="rounded-lg bg-orange-500 px-3 py-2 text-xs font-medium text-white disabled:opacity-40"
            >
              Save
            </button>
          </div>
        </form>
      </div>

      {/* Record Nozzle Reading Form */}
      <motion.form
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={handleAddReading}
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Record Nozzle Meter Reading</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Linked to active shift <span className="font-mono text-orange-500">{openShift?.shiftCode}</span>
            </p>
          </div>
          {activeNozzle && (
            <span className="rounded-lg bg-[var(--bg-subtle)] px-3 py-1 text-xs tabular-nums text-[var(--text-secondary)]">
              Opening Meter: <strong className="text-[var(--text-primary)]">{activeNozzle.currentMeter.toFixed(3)} L</strong>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Nozzle</label>
            <select
              value={selectedNozzle}
              onChange={(e) => setSelectedNozzle(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
            >
              {nozzles.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.code} ({n.fuelCode})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Closing Meter (L)</label>
            <input
              type="number"
              step="0.001"
              required
              placeholder={activeNozzle ? `> ${activeNozzle.currentMeter}` : ''}
              value={closingMeter}
              onChange={(e) => setClosingMeter(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Test Fuel (L)</label>
            <input
              type="number"
              step="0.001"
              value={testLitres}
              onChange={(e) => setTestLitres(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs text-[var(--text-primary)]"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-medium text-white shadow-sm shadow-orange-500/20"
            >
              <Plus className="h-3.5 w-3.5" />
              Save Reading
            </button>
          </div>
        </div>
      </motion.form>

      {/* Readings History Table */}
      <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-subtle)] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Nozzle Sales History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Nozzle</th>
                <th className="px-4 py-3 font-medium">Fuel</th>
                <th className="px-4 py-3 font-medium text-right">Opening</th>
                <th className="px-4 py-3 font-medium text-right">Closing</th>
                <th className="px-4 py-3 font-medium text-right">Test (L)</th>
                <th className="px-4 py-3 font-medium text-right">Net Sold</th>
                <th className="px-4 py-3 font-medium text-right">Snapshot Price</th>
                <th className="px-4 py-3 font-medium text-right">Sales Value</th>
                <th className="px-4 py-3 font-medium">Recorded</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {nozzleReadings.map((r) => {
                const net = r.closingReading - r.openingReading - r.testLitres;
                const val = net * r.appliedPrice;
                return (
                  <tr key={r.id} className="hover:bg-[var(--bg-surface-hover)]">
                    <td className="px-4 py-3 font-mono font-semibold text-[var(--text-primary)]">{r.nozzleCode}</td>
                    <td className="px-4 py-3">
                      <StatusBadge variant={r.fuelCode === 'PETROL' ? 'info' : 'pending'} label={r.fuelCode} />
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-[var(--text-secondary)]">{r.openingReading.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-[var(--text-primary)]">{r.closingReading.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-[var(--text-muted)]">{r.testLitres.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold text-[var(--text-primary)]">
                      {formatLitres(net, 2)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-[var(--text-secondary)]">₹{r.appliedPrice.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold text-emerald-500">{formatINR(val)}</td>
                    <td className="px-4 py-3 text-[var(--text-muted)]">{formatDateTime(r.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
