import { useState } from 'react';
import { Plus, RotateCcw } from 'lucide-react';
import { usePumpStore } from '@/stores/pumpStore';
import { formatDateDDMMYYYY, formatINR } from '@/lib/utils';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function ExpensesPage() {
  const { expenses, shifts, currentUser, recordExpense, softDeleteExpense } = usePumpStore();
  const activeShift = shifts.find((s) => s.status === 'open');

  const [category, setCategory] = useState('Maintenance');
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState<'cash' | 'bank' | 'upi'>('cash');
  const [description, setDescription] = useState('');

  const activeExpenses = expenses.filter((e) => !e.isDeleted);
  const totalExp = activeExpenses.reduce((s, e) => s + e.amount, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !description) return;
    recordExpense({
      shiftId: activeShift?.id,
      expenseDate: new Date().toISOString().slice(0, 10),
      category,
      amount: Number(amount),
      paymentSource: source,
      description,
    });
    setAmount('');
    setDescription('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">Expense Management</h1>
          <p className="text-xs text-[var(--text-muted)]">
            Tracked separately from sales; non-destructive reversal preserves audit history
          </p>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs">
          Active Expenses: <strong className="tabular-nums text-rose-500">{formatINR(totalExp)}</strong>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3"
      >
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Log Operational Expense</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            <option>Maintenance</option>
            <option>Electricity & DG</option>
            <option>Staff Tea & Welfare</option>
            <option>Stationery & Supplies</option>
            <option>Calibration & Misc</option>
          </select>
          <select
            value={source}
            onChange={(e) => setSource(e.target.value as 'cash' | 'bank' | 'upi')}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            <option value="cash">Paid from Cash</option>
            <option value="bank">Paid from Bank</option>
            <option value="upi">Paid via UPI</option>
          </select>
          <input
            type="number"
            required
            placeholder="Amount (₹)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs text-[var(--text-primary)]"
          />
          <input
            required
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          <button
            type="submit"
            className="flex items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-medium text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Save Expense
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Description</th>
              <th className="px-4 py-3 font-medium">Source</th>
              <th className="px-4 py-3 font-medium text-right">Amount</th>
              <th className="px-4 py-3 font-medium">Recorded By</th>
              <th className="px-4 py-3 font-medium text-right">Audit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {expenses.map((e) => (
              <tr
                key={e.id}
                className={`hover:bg-[var(--bg-surface-hover)] ${e.isDeleted ? 'opacity-45 line-through' : ''}`}
              >
                <td className="px-4 py-3 text-[var(--text-secondary)]">{formatDateDDMMYYYY(e.expenseDate)}</td>
                <td className="px-4 py-3 font-medium text-[var(--text-primary)]">{e.category}</td>
                <td className="px-4 py-3 text-[var(--text-secondary)]">{e.description}</td>
                <td className="px-4 py-3">
                  <StatusBadge variant="info" label={e.paymentSource.toUpperCase()} />
                </td>
                <td className="px-4 py-3 text-right tabular-nums font-semibold text-rose-500">
                  {formatINR(e.amount)}
                </td>
                <td className="px-4 py-3 text-[var(--text-muted)]">{e.recordedBy}</td>
                <td className="px-4 py-3 text-right">
                  {!e.isDeleted && currentUser?.role === 'admin' ? (
                    <button
                      type="button"
                      onClick={() => softDeleteExpense(e.id)}
                      title="Reverse / Soft-delete"
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-rose-500 hover:bg-rose-500/10"
                    >
                      <RotateCcw className="h-3 w-3" /> Reverse
                    </button>
                  ) : (
                    <span className="text-[11px] text-[var(--text-muted)]">{e.isDeleted ? 'Reversed' : 'Locked'}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
