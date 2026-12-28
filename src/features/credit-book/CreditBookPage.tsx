import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Plus, UserPlus } from 'lucide-react';
import { getCustomerBalance, usePumpStore } from '@/stores/pumpStore';
import { formatDateTime, formatINR } from '@/lib/utils';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function CreditBookPage() {
  const { customers, creditTransactions, recordCreditTx, addCustomer } = usePumpStore();
  const [expandedId, setExpandedId] = useState<string | null>(customers[0]?.id ?? null);

  const [txType, setTxType] = useState<'issue' | 'repayment'>('repayment');
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? '');
  const [paymentMode, setPaymentMode] = useState<'cash' | 'upi' | 'bank'>('cash');
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');

  const [showNewCust, setShowNewCust] = useState(false);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custVehicles, setCustVehicles] = useState('');

  const totalReceivable = customers.reduce(
    (s, c) => s + getCustomerBalance(c.id, creditTransactions),
    0
  );

  const handleTx = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(amount);
    if (!val || !customerId) return;
    recordCreditTx({
      customerId,
      txType,
      paymentMode: txType === 'repayment' ? paymentMode : undefined,
      amount: val,
      description: desc || (txType === 'issue' ? 'Fuel credit issued' : `Repayment via ${paymentMode.toUpperCase()}`),
    });
    setAmount('');
    setDesc('');
  };

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName) return;
    addCustomer({ name: custName, phone: custPhone, vehicleNumbers: custVehicles, creditLimit: 100000 });
    setCustName('');
    setCustPhone('');
    setCustVehicles('');
    setShowNewCust(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Credit Book Management
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Credit issued = receivable (not cash collected). Repayments reduce receivables only.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs">
            Total Receivable: <strong className="tabular-nums text-amber-500">{formatINR(totalReceivable, false)}</strong>
          </div>
          <button
            type="button"
            onClick={() => setShowNewCust((s) => !s)}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <UserPlus className="h-3.5 w-3.5" /> New Customer
          </button>
        </div>
      </div>

      {showNewCust && (
        <form
          onSubmit={handleAddCustomer}
          className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-4"
        >
          <input
            required
            placeholder="Party / Fleet Name"
            value={custName}
            onChange={(e) => setCustName(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
          />
          <input
            placeholder="Phone"
            value={custPhone}
            onChange={(e) => setCustPhone(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
          />
          <input
            placeholder="Vehicle Numbers"
            value={custVehicles}
            onChange={(e) => setCustVehicles(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
          />
          <button type="submit" className="rounded-lg bg-orange-500 px-3 py-2 text-xs font-medium text-white">
            Add Customer
          </button>
        </form>
      )}

      {/* Record Credit / Repayment Form */}
      <form
        onSubmit={handleTx}
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3"
      >
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Record Credit or Repayment</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <select
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <select
            value={txType}
            onChange={(e) => setTxType(e.target.value as 'issue' | 'repayment')}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            <option value="repayment">Repayment (Reduces Receivable)</option>
            <option value="issue">Issue Credit (Increases Receivable)</option>
          </select>

          {txType === 'repayment' ? (
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value as 'cash' | 'upi' | 'bank')}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
            >
              <option value="cash">Cash (Increases Pump Cash)</option>
              <option value="upi">UPI (Increases Bank)</option>
              <option value="bank">NEFT / Bank (Increases Bank)</option>
            </select>
          ) : (
            <input
              placeholder="Vehicle / Slip Ref"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          )}

          <input
            type="number"
            required
            placeholder="Amount (₹)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs text-[var(--text-primary)]"
          />

          <button
            type="submit"
            className="flex items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-medium text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Record Entry
          </button>
        </div>
      </form>

      {/* Expandable Customer Ledger Table (Phenomenon Inspiration #2 pattern!) */}
      <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="grid grid-cols-12 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-xs font-medium text-[var(--text-muted)]">
          <div className="col-span-5">Customer / Fleet</div>
          <div className="col-span-2 text-right">Transactions</div>
          <div className="col-span-2 text-right">Share</div>
          <div className="col-span-3 text-right">Outstanding Balance</div>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {customers.map((c) => {
            const bal = getCustomerBalance(c.id, creditTransactions);
            const txs = creditTransactions.filter((t) => t.customerId === c.id);
            const isExpanded = expandedId === c.id;
            const share = totalReceivable > 0 ? (bal / totalReceivable) * 100 : 0;

            return (
              <div key={c.id}>
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : c.id)}
                  className="grid w-full grid-cols-12 items-center px-4 py-3.5 text-left text-xs transition-colors hover:bg-[var(--bg-surface-hover)]"
                >
                  <div className="col-span-5 flex items-center gap-2.5">
                    <ChevronRight
                      className={`h-4 w-4 text-[var(--text-muted)] transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                    />
                    <div>
                      <p className="font-semibold text-[var(--text-primary)]">{c.name}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">{c.vehicleNumbers || c.phone}</p>
                    </div>
                  </div>
                  <div className="col-span-2 text-right tabular-nums text-[var(--text-secondary)]">{txs.length}</div>
                  <div className="col-span-2 text-right tabular-nums text-[var(--text-muted)]">{share.toFixed(1)}%</div>
                  <div className="col-span-3 text-right tabular-nums font-semibold text-amber-500">
                    {formatINR(bal)}
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                      className="overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70"
                    >
                      <div className="px-10 py-3 space-y-2">
                        {txs.map((t) => (
                          <div
                            key={t.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-medium text-[var(--text-primary)]">{t.description}</p>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                {formatDateTime(t.txDate)} • By {t.recordedBy}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              <StatusBadge
                                variant={t.txType === 'issue' ? 'pending' : 'paid'}
                                label={t.txType === 'issue' ? 'Issued' : `Repaid (${t.paymentMode?.toUpperCase()})`}
                              />
                              <span
                                className={`tabular-nums font-semibold ${
                                  t.txType === 'issue' ? 'text-amber-500' : 'text-emerald-500'
                                }`}
                              >
                                {t.txType === 'issue' ? '+' : '-'}
                                {formatINR(t.amount)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
