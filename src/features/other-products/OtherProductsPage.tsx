import { useState } from 'react';
import { Package, Plus } from 'lucide-react';
import { usePumpStore } from '@/stores/pumpStore';
import { formatDateTime, formatINR } from '@/lib/utils';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function OtherProductsPage() {
  const { otherProducts, otherProductSales, shifts, addOtherProductSale } = usePumpStore();
  const activeShift = shifts.find((s) => s.status === 'open') ?? shifts[0];

  const [productId, setProductId] = useState(otherProducts[0]?.id ?? '');
  const [qty, setQty] = useState('1');
  const [method, setMethod] = useState<'cash' | 'upi' | 'card' | 'credit'>('cash');

  const handleSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShift) return;
    addOtherProductSale({
      shiftId: activeShift.id,
      productId,
      quantity: Number(qty) || 1,
      paymentMethod: method,
    });
    setQty('1');
  };

  const totalProdRevenue = otherProductSales.reduce((s, p) => s + p.quantity * p.unitPrice, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Other Product Sales
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Lubricants, coolants & DEF — included in shift summaries and revenue reports
          </p>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs">
          Total Sales: <strong className="tabular-nums text-emerald-500">{formatINR(totalProdRevenue)}</strong>
        </div>
      </div>

      {/* Product Catalog Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {otherProducts.map((p) => (
          <div key={p.id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-start justify-between">
              <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                {p.sku}
              </span>
              <Package className="h-4 w-4 text-orange-500" />
            </div>
            <p className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">{p.name}</p>
            <div className="mt-3 flex items-baseline justify-between text-xs">
              <span className="tabular-nums font-semibold text-emerald-500">{formatINR(p.unitPrice, false)}</span>
              <span className="text-[var(--text-muted)]">Stock: {p.stockQty} units</span>
            </div>
          </div>
        ))}
      </div>

      {/* Record Sale Form */}
      <form
        onSubmit={handleSale}
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Record Non-Fuel Sale</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Product</label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
            >
              {otherProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (₹{p.unitPrice})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Qty & Payment</label>
            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="w-20 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as 'cash' | 'upi' | 'card' | 'credit')}
                className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="credit">Credit</option>
              </select>
            </div>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-medium text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Record Sale
            </button>
          </div>
        </div>
      </form>

      {/* Sales Table */}
      <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium text-right">Qty</th>
              <th className="px-4 py-3 font-medium text-right">Unit Price</th>
              <th className="px-4 py-3 font-medium text-right">Total</th>
              <th className="px-4 py-3 font-medium">Method</th>
              <th className="px-4 py-3 font-medium">Recorded</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {otherProductSales.map((s) => (
              <tr key={s.id} className="hover:bg-[var(--bg-surface-hover)]">
                <td className="px-4 py-3 font-medium text-[var(--text-primary)]">{s.productName}</td>
                <td className="px-4 py-3 text-right tabular-nums">{s.quantity}</td>
                <td className="px-4 py-3 text-right tabular-nums text-[var(--text-secondary)]">{formatINR(s.unitPrice)}</td>
                <td className="px-4 py-3 text-right tabular-nums font-semibold text-emerald-500">
                  {formatINR(s.quantity * s.unitPrice)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge variant="info" label={s.paymentMethod.toUpperCase()} />
                </td>
                <td className="px-4 py-3 text-[var(--text-muted)]">{formatDateTime(s.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
