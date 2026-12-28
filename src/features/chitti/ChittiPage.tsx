import { useState } from 'react';
import { BookOpenCheck, CheckCircle2, Plus } from 'lucide-react';
import { usePumpStore } from '@/stores/pumpStore';
import { formatDateTime, formatINR } from '@/lib/utils';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function ChittiPage() {
  const { chittiEntries, shifts, addChitti, settleChitti } = usePumpStore();
  const activeShift = shifts.find((s) => s.status === 'open') ?? shifts[0];

  const [refNo, setRefNo] = useState('');
  const [party, setParty] = useState('');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');

  const openTotal = chittiEntries.filter((c) => c.status === 'open').reduce((s, c) => s + c.amount, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refNo || !party || !amount) return;
    addChitti({
      shiftId: activeShift?.id,
      referenceNo: refNo,
      partyName: party,
      amount: Number(amount),
      notes,
    });
    setRefNo('');
    setParty('');
    setAmount('');
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">Chitti Management</h1>
          <p className="text-xs text-[var(--text-muted)]">
            Tracked separately from Credit Book — never treated as collected revenue until settled
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs">
          <BookOpenCheck className="h-4 w-4 text-rose-500" />
          Open Chitti Total: <strong className="tabular-nums text-rose-500">{formatINR(openTotal, false)}</strong>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3"
      >
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Record New Chitti Slip</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <input
            required
            placeholder="Slip Ref # (e.g. CHT-084)"
            value={refNo}
            onChange={(e) => setRefNo(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          <input
            required
            placeholder="Party / Driver Name"
            value={party}
            onChange={(e) => setParty(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          <input
            type="number"
            required
            placeholder="Amount (₹)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs text-[var(--text-primary)]"
          />
          <input
            placeholder="Notes / Vehicle"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          <button
            type="submit"
            className="flex items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-medium text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Add Chitti
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Slip Ref</th>
              <th className="px-4 py-3 font-medium">Party & Notes</th>
              <th className="px-4 py-3 font-medium text-right">Amount</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Recorded</th>
              <th className="px-4 py-3 font-medium text-right">Settlement</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {chittiEntries.map((c) => (
              <tr key={c.id} className="hover:bg-[var(--bg-surface-hover)]">
                <td className="px-4 py-3 font-mono font-semibold text-[var(--text-primary)]">{c.referenceNo}</td>
                <td className="px-4 py-3">
                  <p className="font-medium text-[var(--text-primary)]">{c.partyName}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">{c.notes}</p>
                </td>
                <td className="px-4 py-3 text-right tabular-nums font-semibold text-[var(--text-primary)]">
                  {formatINR(c.amount)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge
                    variant={c.status === 'open' ? 'pending' : 'settled'}
                    label={c.status === 'settled' ? `Settled (${c.settledMode?.toUpperCase()})` : 'Open'}
                  />
                </td>
                <td className="px-4 py-3 text-[var(--text-muted)]">{formatDateTime(c.createdAt)}</td>
                <td className="px-4 py-3 text-right">
                  {c.status === 'open' ? (
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => settleChitti(c.id, 'cash')}
                        className="rounded-md bg-emerald-500/12 px-2 py-1 text-[11px] font-medium text-emerald-500 hover:bg-emerald-500/20"
                      >
                        Settle Cash
                      </button>
                      <button
                        type="button"
                        onClick={() => settleChitti(c.id, 'upi')}
                        className="rounded-md bg-sky-500/12 px-2 py-1 text-[11px] font-medium text-sky-500 hover:bg-sky-500/20"
                      >
                        Settle UPI
                      </button>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-500">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Done
                    </span>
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
