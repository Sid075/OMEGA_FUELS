import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  CreditCard,
  Droplets,
  Fuel,
  Landmark,
  Lock,
  Package,
  Plus,
  Receipt,
  Save,
  Users,
  Wallet,
} from 'lucide-react';
import { getCustomerBalance, getLatestPrice, usePumpStore } from '@/stores/pumpStore';
import { formatDateDDMMYYYY, formatDateTime, formatINR, formatLitres } from '@/lib/utils';
import { StatusBadge } from '@/components/shared/StatusBadge';
import type { FuelCode, ShiftType } from '@/types';

export function ShiftsPage() {
  const state = usePumpStore();
  const {
    shifts,
    employees,
    nozzles,
    nozzleReadings,
    fuelPrices,
    otherProducts,
    otherProductSales,
    customers,
    creditTransactions,
    fuelUsage,
    expenses,
    movements,
    openShift,
    updateShiftEmployees,
    saveShiftDraft,
    closeShift,
    addNozzleReading,
    addOtherProductSale,
    addCustomer,
    recordCreditTx,
    recordFuelUsage,
    recordExpense,
    recordMovement,
  } = state;

  const defaultShift = shifts.find((s) => s.status === 'open') ?? shifts[0];
  const [selectedShiftId, setSelectedShiftId] = useState<string>(defaultShift?.id ?? '');
  const selectedShift = shifts.find((s) => s.id === selectedShiftId) ?? defaultShift;
  const isLocked = selectedShift ? selectedShift.status !== 'open' : true;

  // Open new shift drawer
  const [showOpenForm, setShowOpenForm] = useState(false);
  const [newShiftType, setNewShiftType] = useState<ShiftType>('Evening');
  const [newShiftStaff, setNewShiftStaff] = useState<string[]>(['emp-1', 'emp-2']);
  const [newShiftNotes, setNewShiftNotes] = useState('');

  // Shift Payment Collections + Chitti state (synced with selectedShift)
  const [payCash, setPayCash] = useState('0');
  const [payUpi, setPayUpi] = useState('0');
  const [payCard, setPayCard] = useState('0');
  const [payCredit, setPayCredit] = useState('0');
  const [chittiAmt, setChittiAmt] = useState('0');
  const [chittiSource, setChittiSource] = useState<'cash' | 'bank'>('cash');
  const [shiftNotes, setShiftNotes] = useState('');

  useEffect(() => {
    if (!selectedShift) return;
    setPayCash(String(selectedShift.payments.cash));
    setPayUpi(String(selectedShift.payments.upi));
    setPayCard(String(selectedShift.payments.card));
    setPayCredit(String(selectedShift.payments.credit));
    setChittiAmt(String(selectedShift.payments.chitti));
    setChittiSource(selectedShift.payments.chittiSource ?? 'cash');
    setShiftNotes(selectedShift.notes ?? '');
  }, [selectedShift?.id]);

  // Step 2: Nozzle readings local inputs per nozzle
  const [nozzleDrafts, setNozzleDrafts] = useState<
    Record<string, { opening: string; closing: string; test: string }>
  >({});

  const getNozzleDraft = (nozzleId: string, defaultMeter: number) =>
    nozzleDrafts[nozzleId] ?? { opening: String(defaultMeter), closing: '', test: '0' };

  const updateNozzleDraft = (
    nozzleId: string,
    defaultMeter: number,
    patch: Partial<{ opening: string; closing: string; test: string }>
  ) => {
    const current = getNozzleDraft(nozzleId, defaultMeter);
    setNozzleDrafts((prev) => ({ ...prev, [nozzleId]: { ...current, ...patch } }));
  };

  // Step 4: Credit Given & Repayments Received
  const [creditAction, setCreditAction] = useState<'repayment' | 'issue'>('issue');
  const [repayCustId, setRepayCustId] = useState(customers[0]?.id ?? '');
  const [creditFuel, setCreditFuel] = useState<FuelCode>('DIESEL');
  const [repayAmount, setRepayAmount] = useState('');
  const [repayMode, setRepayMode] = useState<'cash' | 'upi' | 'bank'>('cash');
  const [showNewCreditPerson, setShowNewCreditPerson] = useState(false);
  const [newPersonName, setNewPersonName] = useState('');
  const [newPersonPhone, setNewPersonPhone] = useState('');

  // Step 5: Other Product Sale (typed product name)
  const [prodName, setProdName] = useState('');
  const [prodQty, setProdQty] = useState('1');
  const [prodPrice, setProdPrice] = useState('');
  const [prodMethod, setProdMethod] = useState<'cash' | 'upi' | 'card' | 'credit'>('cash');

  // Step 7: Fuel Usage
  const [usageFuel, setUsageFuel] = useState<FuelCode>('DIESEL');
  const [usageType, setUsageType] = useState<'test' | 'generator' | 'other'>('generator');
  const [usageLitres, setUsageLitres] = useState('');
  const [usageNotes, setUsageNotes] = useState('');

  // Step 8: Expenses / Advances / Withdrawals / Receipts
  const [entryKind, setEntryKind] = useState<
    'expense' | 'employee_advance' | 'withdrawal' | 'owner_collection' | 'bank_deposit' | 'bank_to_cash'
  >('expense');
  const [entrySource, setEntrySource] = useState<'cash' | 'bank' | 'upi'>('cash');
  const [entryParty, setEntryParty] = useState('Maintenance');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryDesc, setEntryDesc] = useState('');

  const petrolPrice = getLatestPrice(fuelPrices, 'PETROL');
  const dieselPrice = getLatestPrice(fuelPrices, 'DIESEL');

  // Shift-linked records
  const shiftReadings = useMemo(
    () => nozzleReadings.filter((r) => r.shiftId === selectedShift?.id),
    [nozzleReadings, selectedShift?.id]
  );
  const shiftProductSales = useMemo(
    () => otherProductSales.filter((p) => p.shiftId === selectedShift?.id),
    [otherProductSales, selectedShift?.id]
  );
  const shiftCreditTxs = useMemo(
    () => creditTransactions.filter((t) => t.shiftId === selectedShift?.id),
    [creditTransactions, selectedShift?.id]
  );
  const shiftRepayments = useMemo(
    () => shiftCreditTxs.filter((t) => t.txType === 'repayment'),
    [shiftCreditTxs]
  );
  const shiftFuelUsage = useMemo(
    () => fuelUsage.filter((u) => u.shiftId === selectedShift?.id),
    [fuelUsage, selectedShift?.id]
  );
  const shiftExpenses = useMemo(
    () => expenses.filter((e) => !e.isDeleted && e.shiftId === selectedShift?.id),
    [expenses, selectedShift?.id]
  );
  const shiftMovements = useMemo(
    () => movements.filter((m) => m.shiftId === selectedShift?.id),
    [movements, selectedShift?.id]
  );

  // Shift Calculations for Step 9 Summary
  const fuelSalesTotal = shiftReadings.reduce(
    (sum, r) => sum + (r.closingReading - r.openingReading - r.testLitres) * r.appliedPrice,
    0
  );
  const fuelLitresTotal = shiftReadings.reduce(
    (sum, r) => sum + (r.closingReading - r.openingReading - r.testLitres),
    0
  );
  const productSalesTotal = shiftProductSales.reduce((sum, p) => sum + p.quantity * p.unitPrice, 0);
  const totalSales = fuelSalesTotal + productSalesTotal;

  const cashCollected = Number(payCash) || 0;
  const upiCollected = Number(payUpi) || 0;
  const cardCollected = Number(payCard) || 0;
  const creditGiven = Number(payCredit) || 0;
  const chittiOut = Number(chittiAmt) || 0;

  const cashCreditRepaid = shiftRepayments
    .filter((t) => t.paymentMode === 'cash')
    .reduce((s, t) => s + t.amount, 0);
  const digitalCreditRepaid = shiftRepayments
    .filter((t) => t.paymentMode !== 'cash')
    .reduce((s, t) => s + t.amount, 0);

  const cashExpenses = shiftExpenses
    .filter((e) => e.paymentSource === 'cash')
    .reduce((s, e) => s + e.amount, 0);
  const totalShiftExpenses = shiftExpenses.reduce((s, e) => s + e.amount, 0);

  const cashOutMovements = shiftMovements
    .filter(
      (m) =>
        m.sourceAccount === 'cash' &&
        (m.movementType === 'employee_advance' ||
          m.movementType === 'withdrawal' ||
          m.movementType === 'owner_collection' ||
          m.movementType === 'bank_deposit')
    )
    .reduce((s, m) => s + m.amount, 0);

  const cashInFromBank = shiftMovements
    .filter((m) => m.movementType === 'bank_to_cash')
    .reduce((s, m) => s + m.amount, 0);

  const totalWithdrawalsAndAdvances = shiftMovements
    .filter((m) => m.movementType === 'employee_advance' || m.movementType === 'withdrawal')
    .reduce((s, m) => s + m.amount, 0);

  const expectedClosingCash =
    cashCollected +
    cashCreditRepaid +
    cashInFromBank -
    (chittiSource === 'cash' ? chittiOut : 0) -
    cashExpenses -
    cashOutMovements;

  const buildPaymentsPayload = () => ({
    cash: cashCollected,
    upi: upiCollected,
    card: cardCollected,
    credit: creditGiven,
    chitti: chittiOut,
    chittiSource,
  });

  const handleOpenShift = (e: React.FormEvent) => {
    e.preventDefault();
    const newId = openShift(newShiftType, newShiftStaff, newShiftNotes);
    setSelectedShiftId(newId);
    setShowOpenForm(false);
    setNewShiftNotes('');
  };

  const handleRecordNozzle = (nozzleId: string, defaultMeter: number) => {
    if (!selectedShift) return;
    const draft = getNozzleDraft(nozzleId, defaultMeter);
    const closingVal = Number(draft.closing);
    const openingVal = Number(draft.opening);
    if (!draft.closing || Number.isNaN(closingVal)) return;
    addNozzleReading({
      shiftId: selectedShift.id,
      nozzleId,
      openingReading: openingVal,
      closingReading: closingVal,
      testLitres: Number(draft.test) || 0,
    });
    setNozzleDrafts((prev) => ({
      ...prev,
      [nozzleId]: { opening: String(closingVal), closing: '', test: '0' },
    }));
  };

  const handleAddCreditPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPersonName.trim()) return;
    const newId = addCustomer({
      name: newPersonName.trim(),
      phone: newPersonPhone.trim(),
      vehicleNumbers: '',
      creditLimit: 100000,
    });
    setRepayCustId(newId);
    setNewPersonName('');
    setNewPersonPhone('');
    setShowNewCreditPerson(false);
  };

  const handleRecordCreditTx = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShift || !repayCustId || !repayAmount) return;
    const amt = Number(repayAmount);
    recordCreditTx({
      customerId: repayCustId,
      shiftId: selectedShift.id,
      txType: creditAction,
      paymentMode: creditAction === 'repayment' ? repayMode : undefined,
      amount: amt,
      description:
        creditAction === 'issue'
          ? `${creditFuel === 'PETROL' ? 'Petrol' : 'Diesel'} credit (${selectedShift.shiftCode})`
          : `Repayment via ${repayMode.toUpperCase()} (${selectedShift.shiftCode})`,
    });
    if (creditAction === 'issue') {
      setPayCredit((prev) => String((Number(prev) || 0) + amt));
    }
    setRepayAmount('');
  };

  const handleRecordProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShift || !prodName.trim() || !prodPrice) return;
    addOtherProductSale({
      shiftId: selectedShift.id,
      productName: prodName.trim(),
      quantity: Number(prodQty) || 1,
      unitPrice: Number(prodPrice) || 0,
      paymentMethod: prodMethod,
    });
    setProdName('');
    setProdQty('1');
    setProdPrice('');
  };

  const handleRecordUsage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShift || !usageLitres) return;
    recordFuelUsage({
      shiftId: selectedShift.id,
      fuelCode: usageFuel,
      usageType,
      litres: Number(usageLitres),
      notes: usageNotes || `${usageType} fuel during ${selectedShift.shiftCode}`,
    });
    setUsageLitres('');
    setUsageNotes('');
  };

  const handleRecordOutflow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShift || !entryAmount) return;
    const amt = Number(entryAmount);
    if (entryKind === 'expense') {
      recordExpense({
        shiftId: selectedShift.id,
        expenseDate: selectedShift.shiftDate,
        category: entryParty || 'General',
        amount: amt,
        paymentSource: entrySource,
        description: entryDesc || entryParty,
      });
    } else {
      recordMovement({
        shiftId: selectedShift.id,
        movementType: entryKind,
        sourceAccount: entryKind === 'bank_to_cash' ? 'bank' : entrySource === 'upi' ? 'bank' : entrySource,
        amount: amt,
        recipient: entryParty || 'Station Staff',
        purpose: entryDesc || entryKind.replace(/_/g, ' '),
        referenceNo: `SH-${selectedShift.shiftCode.slice(-4)}-${Date.now().toString().slice(-3)}`,
      });
    }
    setEntryAmount('');
    setEntryDesc('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Step 1: Select or Open Shift */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Centralized Shift Entry
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Enter the employee&apos;s end-of-shift machine readings, cash, UPI &amp; swipe collections so the owner can verify remotely
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedShift?.id ?? ''}
            onChange={(e) => setSelectedShiftId(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs font-medium text-[var(--text-primary)]"
          >
            {shifts.map((sh) => (
              <option key={sh.id} value={sh.id}>
                {sh.shiftCode} • {formatDateDDMMYYYY(sh.shiftDate)} ({sh.shiftType}) [{sh.status.toUpperCase()}]
              </option>
            ))}
          </select>

          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => setShowOpenForm((s) => !s)}
            className="flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-medium text-white shadow-sm shadow-orange-500/20"
          >
            <Plus className="h-4 w-4" />
            Open New Shift
          </motion.button>
        </div>
      </div>

      {/* Open New Shift Drawer */}
      {showOpenForm && (
        <motion.form
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleOpenShift}
          className="rounded-xl border border-orange-500/40 bg-[var(--bg-surface)] p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">1. Open New Shift & Assign Employees</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Shift Slot</label>
              <select
                value={newShiftType}
                onChange={(e) => setNewShiftType(e.target.value as ShiftType)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="Morning">Morning (06:00 - 14:00)</option>
                <option value="Evening">Evening (14:00 - 22:00)</option>
                <option value="Night">Night (22:00 - 06:00)</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Assign Staff</label>
              <div className="flex flex-wrap gap-2">
                {employees.filter((e) => e.isActive).map((emp) => {
                  const checked = newShiftStaff.includes(emp.id);
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() =>
                        setNewShiftStaff((prev) =>
                          checked ? prev.filter((id) => id !== emp.id) : [...prev, emp.id]
                        )
                      }
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                        checked
                          ? 'border-orange-500 bg-orange-500/12 text-orange-500'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {emp.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowOpenForm(false)}
              className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-orange-500 px-4 py-1.5 text-xs font-medium text-white">
              Start Shift
            </button>
          </div>
        </motion.form>
      )}

      {!selectedShift && (
        <div className="card-surface rounded-xl p-10 text-center">
          <Clock className="mx-auto h-8 w-8 text-orange-500" />
          <h2 className="mt-3 text-sm font-semibold text-[var(--text-primary)]">No shifts recorded yet</h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Click <strong>Open New Shift</strong> above to start your first shift entry.
          </p>
        </div>
      )}

      {selectedShift && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left 8 Columns: Steps 1 to 8 */}
          <div className="space-y-5 xl:col-span-8">
            {/* Step 1: Selected Shift & Staff Assignment */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 text-orange-500" />
                  <span className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                    {selectedShift.shiftCode}
                  </span>
                  <StatusBadge variant={selectedShift.status} />
                  {isLocked && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                      <Lock className="h-3 w-3" /> Read-only (Closed)
                    </span>
                  )}
                </div>
                <span className="text-xs text-[var(--text-muted)]">
                  {formatDateDDMMYYYY(selectedShift.shiftDate)} • {selectedShift.shiftType}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)]">
                  <Users className="h-3.5 w-3.5" /> Assigned:
                </span>
                {employees.filter((e) => e.isActive).map((emp) => {
                  const assigned = selectedShift.assignedEmployeeIds.includes(emp.id);
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      disabled={isLocked}
                      onClick={() => {
                        const next = assigned
                          ? selectedShift.assignedEmployeeIds.filter((id) => id !== emp.id)
                          : [...selectedShift.assignedEmployeeIds, emp.id];
                        updateShiftEmployees(selectedShift.id, next);
                      }}
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors disabled:cursor-default ${
                        assigned
                          ? 'border-orange-500/40 bg-orange-500/12 text-orange-500'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                      }`}
                    >
                      {emp.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Nozzle Machine Readings */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Fuel className="h-4 w-4 text-sky-500" />
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    2. Nozzle Machine Readings
                  </h2>
                </div>
                <span className="text-xs text-[var(--text-muted)]">
                  Active Rates: Petrol ₹{petrolPrice.toFixed(2)}/L • Diesel ₹{dieselPrice.toFixed(2)}/L
                </span>
              </div>

              {!isLocked && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                      <tr>
                        <th className="pb-2 font-medium">Nozzle</th>
                        <th className="pb-2 font-medium">Opening (L)</th>
                        <th className="pb-2 font-medium">Closing (L)</th>
                        <th className="pb-2 font-medium">Test (L)</th>
                        <th className="pb-2 font-medium text-right">Litres Sold</th>
                        <th className="pb-2 font-medium text-right">Sales (₹)</th>
                        <th className="pb-2 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {nozzles.map((n) => {
                        const draft = getNozzleDraft(n.id, n.currentMeter);
                        const rate = n.fuelCode === 'PETROL' ? petrolPrice : dieselPrice;
                        const net =
                          draft.closing !== ''
                            ? Math.max(0, Number(draft.closing) - Number(draft.opening) - (Number(draft.test) || 0))
                            : 0;
                        const amt = net * rate;
                        return (
                          <tr key={n.id}>
                            <td className="py-2.5 pr-2 font-mono font-semibold text-[var(--text-primary)]">
                              {n.code}{' '}
                              <span className="text-[10px] font-normal text-[var(--text-muted)]">({n.fuelCode[0]})</span>
                            </td>
                            <td className="py-2.5 pr-2">
                              <input
                                type="number"
                                step="0.001"
                                value={draft.opening}
                                onChange={(e) => updateNozzleDraft(n.id, n.currentMeter, { opening: e.target.value })}
                                className="w-28 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 tabular-nums text-xs"
                              />
                            </td>
                            <td className="py-2.5 pr-2">
                              <input
                                type="number"
                                step="0.001"
                                placeholder={`> ${draft.opening}`}
                                value={draft.closing}
                                onChange={(e) => updateNozzleDraft(n.id, n.currentMeter, { closing: e.target.value })}
                                className="w-28 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 tabular-nums text-xs"
                              />
                            </td>
                            <td className="py-2.5 pr-2">
                              <input
                                type="number"
                                step="0.01"
                                value={draft.test}
                                onChange={(e) => updateNozzleDraft(n.id, n.currentMeter, { test: e.target.value })}
                                className="w-16 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 tabular-nums text-xs"
                              />
                            </td>
                            <td className="py-2.5 pr-2 text-right tabular-nums font-medium">
                              {net > 0 ? formatLitres(net, 2) : '—'}
                            </td>
                            <td className="py-2.5 pr-2 text-right tabular-nums font-semibold text-emerald-500">
                              {amt > 0 ? formatINR(amt) : '—'}
                            </td>
                            <td className="py-2.5 text-right">
                              <button
                                type="button"
                                disabled={!draft.closing || net <= 0}
                                onClick={() => handleRecordNozzle(n.id, n.currentMeter)}
                                className="rounded-md bg-orange-500 px-2.5 py-1 text-[11px] font-medium text-white disabled:opacity-40"
                              >
                                Record
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {shiftReadings.length > 0 && (
                <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">
                    Recorded in {selectedShift.shiftCode} ({shiftReadings.length})
                  </p>
                  {shiftReadings.map((r) => {
                    const net = r.closingReading - r.openingReading - r.testLitres;
                    return (
                      <div
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                      >
                        <span className="font-mono font-semibold">{r.nozzleCode} ({r.fuelCode})</span>
                        <span className="tabular-nums text-[var(--text-muted)]">
                          {r.openingReading.toFixed(2)} → {r.closingReading.toFixed(2)} (Test {r.testLitres}L)
                        </span>
                        <span className="tabular-nums font-medium">{formatLitres(net, 2)} @ ₹{r.appliedPrice.toFixed(2)}</span>
                        <span className="tabular-nums font-semibold text-emerald-500">
                          {formatINR(net * r.appliedPrice)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 3: Payment Collections */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-emerald-500" />
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  3. Payment Collections
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Cash (₹)</label>
                  <input
                    type="number"
                    disabled={isLocked}
                    value={payCash}
                    onChange={(e) => setPayCash(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">GPay / UPI (₹)</label>
                  <input
                    type="number"
                    disabled={isLocked}
                    value={payUpi}
                    onChange={(e) => setPayUpi(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Card / Swipe (₹)</label>
                  <input
                    type="number"
                    disabled={isLocked}
                    value={payCard}
                    onChange={(e) => setPayCard(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-amber-500">Credit Given (₹)</label>
                  <input
                    type="number"
                    disabled={isLocked}
                    value={payCredit}
                    onChange={(e) => setPayCredit(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
                  />
                </div>
              </div>

              {/* Live Sales vs Collections Balance Check */}
              {(() => {
                const accounted = cashCollected + upiCollected + cardCollected + creditGiven;
                const diff = accounted - totalSales;
                const balanced = Math.abs(diff) < 1;
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-canvas)] px-3.5 py-2 text-xs">
                    <span className="text-[var(--text-secondary)]">
                      Accounted Payments:{' '}
                      <strong className="tabular-nums text-[var(--text-primary)]">{formatINR(accounted)}</strong>
                    </span>
                    <span
                      className={`tabular-nums font-medium ${
                        balanced
                          ? 'text-emerald-500'
                          : diff > 0
                          ? 'text-sky-500'
                          : 'text-amber-500'
                      }`}
                    >
                      {balanced
                        ? 'Matches Recorded Sales'
                        : `Difference vs. Sales: ${diff > 0 ? '+' : ''}${formatINR(diff)}`}
                    </span>
                  </div>
                );
              })()}
            </div>

            {/* Step 4: Credit Given & Credit Repayments Received */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-amber-500" />
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    4. Credit Given & Repayments (Updates Credit Book)
                  </h2>
                </div>
                {!isLocked && (
                  <button
                    type="button"
                    onClick={() => setShowNewCreditPerson((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <Plus className="h-3.5 w-3.5 text-orange-500" />
                    New Credit Person
                  </button>
                )}
              </div>

              {!isLocked && showNewCreditPerson && (
                <form
                  onSubmit={handleAddCreditPerson}
                  className="grid grid-cols-1 gap-2 rounded-lg border border-orange-500/30 bg-[var(--bg-canvas)] p-3 sm:grid-cols-4"
                >
                  <input
                    required
                    placeholder="Person / Fleet Name"
                    value={newPersonName}
                    onChange={(e) => setNewPersonName(e.target.value)}
                    className="sm:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs"
                  />
                  <input
                    placeholder="Phone (optional)"
                    value={newPersonPhone}
                    onChange={(e) => setNewPersonPhone(e.target.value)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Add Person
                  </button>
                </form>
              )}

              {!isLocked && (
                <form onSubmit={handleRecordCreditTx} className="grid grid-cols-1 gap-2.5 sm:grid-cols-6">
                  <select
                    value={creditAction}
                    onChange={(e) => setCreditAction(e.target.value as 'repayment' | 'issue')}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs"
                  >
                    <option value="issue">Credit Given</option>
                    <option value="repayment">Repayment Received</option>
                  </select>
                  <select
                    value={repayCustId}
                    onChange={(e) => setRepayCustId(e.target.value)}
                    className="sm:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                  >
                    {customers.map((c) => {
                      const bal = getCustomerBalance(c.id, creditTransactions);
                      return (
                        <option key={c.id} value={c.id}>
                          {c.name} (Due: {formatINR(bal, false)})
                        </option>
                      );
                    })}
                  </select>
                  {creditAction === 'issue' ? (
                    <select
                      value={creditFuel}
                      onChange={(e) => setCreditFuel(e.target.value as FuelCode)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs"
                    >
                      <option value="PETROL">Petrol</option>
                      <option value="DIESEL">Diesel</option>
                    </select>
                  ) : (
                    <select
                      value={repayMode}
                      onChange={(e) => setRepayMode(e.target.value as 'cash' | 'upi' | 'bank')}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs"
                    >
                      <option value="cash">Cash (+Cash)</option>
                      <option value="upi">UPI (+Digital)</option>
                      <option value="bank">Bank (+Digital)</option>
                    </select>
                  )}
                  <input
                    type="number"
                    required
                    placeholder="Amount (₹)"
                    value={repayAmount}
                    onChange={(e) => setRepayAmount(e.target.value)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-orange-500 px-3 py-2 text-xs font-medium text-white"
                  >
                    {creditAction === 'issue' ? 'Give Credit' : 'Receive'}
                  </button>
                </form>
              )}

              {shiftCreditTxs.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {shiftCreditTxs.map((t) => {
                    const custName = customers.find((c) => c.id === t.customerId)?.name ?? 'Customer';
                    return (
                      <div
                        key={t.id}
                        className="flex items-center justify-between rounded-lg bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                      >
                        <span className="font-medium">{custName}</span>
                        <StatusBadge
                          variant={t.txType === 'issue' ? 'pending' : 'paid'}
                          label={t.txType === 'issue' ? 'Credit Given' : t.paymentMode?.toUpperCase() || 'CASH'}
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
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 5: Other Product Sales */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-violet-500" />
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">5. Other Product Sales</h2>
              </div>

              {!isLocked && (
                <form onSubmit={handleRecordProduct} className="grid grid-cols-1 gap-2.5 sm:grid-cols-6">
                  <input
                    required
                    placeholder="Type product name (e.g. Servo 20W-40 1L)"
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    className="sm:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    min="1"
                    placeholder="Qty"
                    value={prodQty}
                    onChange={(e) => setProdQty(e.target.value)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
                  />
                  <input
                    type="number"
                    required
                    placeholder="Price (₹)"
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
                  />
                  <select
                    value={prodMethod}
                    onChange={(e) => setProdMethod(e.target.value as 'cash' | 'upi' | 'card' | 'credit')}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs"
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="card">Card</option>
                    <option value="credit">Credit</option>
                  </select>
                  <button
                    type="submit"
                    className="rounded-lg bg-orange-500 px-3 py-2 text-xs font-medium text-white"
                  >
                    Add Sale
                  </button>
                </form>
              )}

              {shiftProductSales.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {shiftProductSales.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                    >
                      <span className="font-medium">{p.productName} ({p.quantity} × ₹{p.unitPrice})</span>
                      <StatusBadge variant="info" label={p.paymentMethod.toUpperCase()} />
                      <span className="tabular-nums font-semibold text-emerald-500">
                        {formatINR(p.quantity * p.unitPrice)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Step 7: Test Fuel, Generator Fuel & Other Usage */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Droplets className="h-4 w-4 text-sky-500" />
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  7. Test Fuel, Generator & Other Fuel Usage
                </h2>
              </div>

              {!isLocked && (
                <form onSubmit={handleRecordUsage} className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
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
                    onChange={(e) => setUsageType(e.target.value as 'test' | 'generator' | 'other')}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                  >
                    <option value="generator">Generator Fuel</option>
                    <option value="test">Test Fuel</option>
                    <option value="other">Other Usage</option>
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
              )}

              {shiftFuelUsage.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {shiftFuelUsage.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between rounded-lg bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                    >
                      <span className="font-medium">{u.fuelCode} — {u.usageType}</span>
                      <span className="text-[var(--text-muted)]">{u.notes}</span>
                      <span className="tabular-nums font-semibold">{formatLitres(u.litres, 2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Step 8: Expenses, Employee Advances, Withdrawals, Chitti & Cash/Bank */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-rose-500" />
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  8. Expenses, Advances, Withdrawals, Chitti & Cash/Bank
                </h2>
              </div>

              {/* Simple Chitti Field inside Section 8 */}
              <div className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
                  <div>
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-rose-500">
                      <BookOpen className="h-3.5 w-3.5" /> Chitti Given Out (₹)
                    </label>
                    <input
                      type="number"
                      disabled={isLocked}
                      value={chittiAmt}
                      onChange={(e) => setChittiAmt(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 tabular-nums text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Deduct From</label>
                    <select
                      disabled={isLocked}
                      value={chittiSource}
                      onChange={(e) => setChittiSource(e.target.value as 'cash' | 'bank')}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                    >
                      <option value="cash">Cash (Default)</option>
                      <option value="bank">Bank / UPI</option>
                    </select>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Money given out during this shift; deducted from {chittiSource.toUpperCase()} balance.
                  </p>
                </div>
              </div>

              {!isLocked && (
                <form onSubmit={handleRecordOutflow} className="grid grid-cols-1 gap-2.5 sm:grid-cols-6">
                  <select
                    value={entryKind}
                    onChange={(e) => {
                      const k = e.target.value as typeof entryKind;
                      setEntryKind(k);
                      if (k === 'expense') setEntryParty('Maintenance');
                      else if (k === 'owner_collection') setEntryParty('Arjun Mehta (Owner)');
                      else if (k === 'bank_deposit') setEntryParty('HDFC Current A/C');
                      else setEntryParty('');
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs"
                  >
                    <option value="expense">Expense</option>
                    <option value="employee_advance">Employee Advance</option>
                    <option value="withdrawal">Withdrawal</option>
                    <option value="owner_collection">Owner Collection</option>
                    <option value="bank_deposit">Cash → Bank Deposit</option>
                    <option value="bank_to_cash">Bank → Cash Received</option>
                  </select>
                  <select
                    value={entrySource}
                    onChange={(e) => setEntrySource(e.target.value as 'cash' | 'bank' | 'upi')}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs"
                  >
                    <option value="cash">Cash</option>
                    <option value="bank">Bank</option>
                    <option value="upi">UPI</option>
                  </select>
                  <input
                    required
                    placeholder={entryKind === 'expense' ? 'Category' : 'Recipient'}
                    value={entryParty}
                    onChange={(e) => setEntryParty(e.target.value)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    required
                    placeholder="Amount (₹)"
                    value={entryAmount}
                    onChange={(e) => setEntryAmount(e.target.value)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-xs"
                  />
                  <input
                    placeholder="Description"
                    value={entryDesc}
                    onChange={(e) => setEntryDesc(e.target.value)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                  />
                  <button type="submit" className="rounded-lg bg-orange-500 px-3 py-2 text-xs font-medium text-white">
                    Record
                  </button>
                </form>
              )}

              {(shiftExpenses.length > 0 || shiftMovements.length > 0) && (
                <div className="space-y-1.5 pt-1">
                  {shiftExpenses.map((e) => (
                    <div
                      key={e.id}
                      className="flex items-center justify-between rounded-lg bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                    >
                      <span className="font-medium">Expense: {e.category} ({e.description})</span>
                      <StatusBadge variant="info" label={e.paymentSource.toUpperCase()} />
                      <span className="tabular-nums font-semibold text-rose-500">-{formatINR(e.amount)}</span>
                    </div>
                  ))}
                  {shiftMovements.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-lg bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                    >
                      <span className="font-medium capitalize">
                        {m.movementType.replace(/_/g, ' ')}: {m.recipient}
                      </span>
                      <StatusBadge variant={m.approvalStatus} />
                      <span className="tabular-nums font-semibold">
                        {m.movementType === 'bank_to_cash' ? '+' : '-'}
                        {formatINR(m.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right 4 Columns: Step 9 & 10 Complete Shift Summary + Save / Close */}
          <div className="xl:col-span-4">
            <div className="sticky top-20 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">9. Digital Shift Slip</h2>
                  <p className="text-[11px] text-[var(--text-muted)]">Owner verification summary</p>
                </div>
                <Landmark className="h-4 w-4 text-orange-500" />
              </div>

              {/* Owner Slip Verification Status */}
              {(() => {
                const accounted = cashCollected + upiCollected + cardCollected + creditGiven;
                const diff = accounted - totalSales;
                const balanced = Math.abs(diff) < 1;
                return (
                  <div
                    className={`rounded-lg border px-3 py-2.5 text-xs ${
                      balanced
                        ? 'border-emerald-500/30 bg-emerald-500/8'
                        : 'border-amber-500/30 bg-amber-500/8'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-[var(--text-secondary)]">Slip Verification</span>
                      <StatusBadge
                        variant={balanced ? 'approved' : 'pending'}
                        label={balanced ? 'Balanced' : diff > 0 ? 'Excess' : 'Short'}
                      />
                    </div>
                    <p className="mt-1 tabular-nums text-[11px] text-[var(--text-muted)]">
                      {balanced
                        ? 'Collections match recorded machine & product sales.'
                        : `Variance vs. sales: ${diff > 0 ? '+' : ''}${formatINR(diff)}`}
                    </p>
                  </div>
                );
              })()}

              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Fuel Sales ({formatLitres(fuelLitresTotal, 1)})</span>
                  <span className="tabular-nums font-medium">{formatINR(fuelSalesTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Other Product Sales</span>
                  <span className="tabular-nums font-medium">{formatINR(productSalesTotal)}</span>
                </div>
                <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2 font-semibold text-[var(--text-primary)]">
                  <span>Total Sales</span>
                  <span className="tabular-nums">{formatINR(totalSales)}</span>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Payment Breakdown
                </p>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Cash Collected</span>
                  <span className="tabular-nums text-emerald-500">{formatINR(cashCollected)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">GPay / UPI</span>
                  <span className="tabular-nums text-sky-500">{formatINR(upiCollected)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Card / Swipe</span>
                  <span className="tabular-nums">{formatINR(cardCollected)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-amber-500">Credit Given (Receivable)</span>
                  <span className="tabular-nums text-amber-500">{formatINR(creditGiven)}</span>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Receipts & Outflows
                </p>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Credit Repaid (Cash)</span>
                  <span className="tabular-nums text-emerald-500">+{formatINR(cashCreditRepaid)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Credit Repaid (Digital)</span>
                  <span className="tabular-nums text-sky-500">+{formatINR(digitalCreditRepaid)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-rose-500">Chitti Paid ({chittiSource.toUpperCase()})</span>
                  <span className="tabular-nums text-rose-500">-{formatINR(chittiOut)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Shift Expenses</span>
                  <span className="tabular-nums text-rose-500">-{formatINR(totalShiftExpenses)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Advances & Withdrawals</span>
                  <span className="tabular-nums text-rose-500">-{formatINR(totalWithdrawalsAndAdvances)}</span>
                </div>
              </div>

              {/* Expected Closing Cash Highlight */}
              <div className="rounded-xl bg-emerald-500/10 p-3.5 ring-1 ring-emerald-500/25">
                <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  Expected Closing Cash (This Shift)
                </p>
                <p className="mt-1 tabular-nums text-2xl font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatINR(expectedClosingCash)}
                </p>
              </div>

              {/* Step 10: Review, Save & Close */}
              {!isLocked ? (
                <div className="space-y-2.5 pt-1">
                  <input
                    placeholder="Shift closing notes (optional)"
                    value={shiftNotes}
                    onChange={(e) => setShiftNotes(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => saveShiftDraft(selectedShift.id, buildPaymentsPayload(), shiftNotes)}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <Save className="h-3.5 w-3.5" /> Save Draft
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => closeShift(selectedShift.id, buildPaymentsPayload(), shiftNotes)}
                      className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2 text-xs font-medium text-white shadow-sm"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Save & Close
                    </motion.button>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-[var(--bg-canvas)] p-3 text-center text-xs text-[var(--text-muted)]">
                  Shift closed {selectedShift.endedAt ? formatDateTime(selectedShift.endedAt) : ''}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Shift History Table (click any row to load into Centralized Shift Entry) */}
      <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-subtle)] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Shift History (Click to Inspect)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Shift Code</th>
                <th className="px-4 py-3 font-medium">Date & Slot</th>
                <th className="px-4 py-3 font-medium">Staff</th>
                <th className="px-4 py-3 font-medium text-right">Cash</th>
                <th className="px-4 py-3 font-medium text-right">UPI + Card</th>
                <th className="px-4 py-3 font-medium text-right">Credit</th>
                <th className="px-4 py-3 font-medium text-right">Chitti Out</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {shifts.map((sh) => {
                const staffNames = sh.assignedEmployeeIds
                  .map((id) => employees.find((e) => e.id === id)?.name.split(' ')[0])
                  .filter(Boolean)
                  .join(', ');
                return (
                <tr
                  key={sh.id}
                  onClick={() => setSelectedShiftId(sh.id)}
                  className={`cursor-pointer transition-colors hover:bg-[var(--bg-surface-hover)] ${
                    sh.id === selectedShift?.id ? 'bg-orange-500/8' : ''
                  }`}
                >
                  <td className="px-4 py-3 font-mono font-semibold text-[var(--text-primary)]">{sh.shiftCode}</td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">
                    {formatDateDDMMYYYY(sh.shiftDate)} • {sh.shiftType}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-muted)]">{staffNames || '—'}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-emerald-500">{formatINR(sh.payments.cash, false)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatINR(sh.payments.upi + sh.payments.card, false)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-amber-500">{formatINR(sh.payments.credit, false)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-rose-500">{formatINR(sh.payments.chitti, false)}</td>
                  <td className="px-4 py-3"><StatusBadge variant={sh.status} /></td>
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
