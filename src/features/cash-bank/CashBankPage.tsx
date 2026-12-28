import { useMemo, useState } from 'react';
import { Check, Flag, Landmark, Plus, Wallet } from 'lucide-react';
import { computeFinancialPosition, usePumpStore } from '@/stores/pumpStore';
import { formatDateTime, formatINR } from '@/lib/utils';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { KPICard } from '@/components/shared/KPICard';
import type { CashBankMovementType } from '@/types';

export function CashBankPage() {
  const state = usePumpStore();
  const pos = useMemo(() => computeFinancialPosition(state), [state]);

  const [movementType, setMovementType] = useState<CashBankMovementType>('owner_collection');
  const [sourceAccount, setSourceAccount] = useState<'cash' | 'bank'>('cash');
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('Arjun Mehta (Owner)');
  const [purpose, setPurpose] = useState('');
  const [filterType, setFilterType] = useState<string>('all');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !recipient) return;
    state.recordMovement({
      movementType,
      sourceAccount,
      amount: Number(amount),
      recipient,
      purpose: purpose || movementType.replace('_', ' '),
      referenceNo: `MOV-${Date.now().toString().slice(-5)}`,
    });
    setAmount('');
    setPurpose('');
  };

  const filtered =
    filterType === 'all'
      ? state.movements
      : state.movements.filter((m) => m.movementType === filterType);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Cash, Withdrawals & Owner Collections
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Transfers between cash & bank never double-count income. Owner collections reduce station cash only.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KPICard
          title="Expected Physical Cash"
          value={pos.expectedCash}
          formatter={(v) => formatINR(v)}
          icon={<Wallet className="h-4 w-4 text-emerald-500" />}
          copyable
        />
        <KPICard
          title="Expected Bank Balance"
          value={pos.expectedBank}
          formatter={(v) => formatINR(v)}
          icon={<Landmark className="h-4 w-4 text-sky-500" />}
          copyable
        />
        <KPICard
          title="Owner Cash Collected"
          value={pos.ownerCashCollections}
          formatter={(v) => formatINR(v)}
          subtitle="Reduces station cash (not an expense)"
        />
      </div>

      {/* Record Movement Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3"
      >
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Record Cash / Bank Movement</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
          <select
            value={movementType}
            onChange={(e) => {
              const t = e.target.value as CashBankMovementType;
              setMovementType(t);
              if (t === 'bank_deposit') {
                setSourceAccount('cash');
                setRecipient('HDFC Current A/C');
              } else if (t === 'owner_collection') {
                setSourceAccount('cash');
                setRecipient('Arjun Mehta (Owner)');
              } else if (t === 'bank_to_cash') {
                setSourceAccount('bank');
                setRecipient('Station Safe');
              } else {
                setRecipient('');
              }
            }}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            <option value="owner_collection">Owner Collection</option>
            <option value="bank_deposit">Cash → Bank Deposit</option>
            <option value="employee_advance">Employee Advance</option>
            <option value="withdrawal">Other Withdrawal</option>
            <option value="bank_to_cash">Bank → Cash Withdrawal</option>
          </select>

          <select
            value={sourceAccount}
            onChange={(e) => setSourceAccount(e.target.value as 'cash' | 'bank')}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            <option value="cash">Source: Cash</option>
            <option value="bank">Source: Bank</option>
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
            placeholder="Recipient"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />

          <input
            placeholder="Purpose / Reference"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />

          <button
            type="submit"
            className="flex items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-medium text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Record
          </button>
        </div>
      </form>

      {/* Chronological Withdrawal & Movement Log */}
      <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Chronological Movement & Withdrawal Audit</h3>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
          >
            <option value="all">All Movements</option>
            <option value="owner_collection">Owner Collections</option>
            <option value="bank_deposit">Bank Deposits</option>
            <option value="employee_advance">Employee Advances</option>
            <option value="withdrawal">Withdrawals</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Date & Time</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Recipient & Purpose</th>
                <th className="px-4 py-3 font-medium">Source</th>
                <th className="px-4 py-3 font-medium text-right">Amount</th>
                <th className="px-4 py-3 font-medium">Approval</th>
                <th className="px-4 py-3 font-medium text-right">Owner Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((m) => (
                <tr key={m.id} className="hover:bg-[var(--bg-surface-hover)]">
                  <td className="px-4 py-3 text-[var(--text-muted)]">{formatDateTime(m.movementAt)}</td>
                  <td className="px-4 py-3 font-medium capitalize text-[var(--text-primary)]">
                    {m.movementType.replace(/_/g, ' ')}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[var(--text-primary)]">{m.recipient}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {m.purpose} • Ref: {m.referenceNo}
                    </p>
                  </td>
                  <td className="px-4 py-3 uppercase text-[var(--text-secondary)]">{m.sourceAccount}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold text-[var(--text-primary)]">
                    {formatINR(m.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge variant={m.approvalStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {state.currentUser?.role === 'admin' && m.approvalStatus === 'pending' ? (
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => state.updateMovementStatus(m.id, 'approved')}
                          className="rounded-md bg-emerald-500/12 p-1.5 text-emerald-500 hover:bg-emerald-500/20"
                          title="Approve"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => state.updateMovementStatus(m.id, 'flagged')}
                          className="rounded-md bg-rose-500/12 p-1.5 text-rose-500 hover:bg-rose-500/20"
                          title="Flag for investigation"
                        >
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-[var(--text-muted)]">{m.recordedBy}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
