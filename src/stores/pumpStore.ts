import { create } from 'zustand';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  syncNozzleReadingToSupabase,
  syncProductSaleToSupabase,
  syncSalesReportToSupabase,
  syncShiftToSupabase,
} from '@/lib/supabaseSync';
import type {
  AuditLogEntry,
  CashBankMovement,
  ChittiEntry,
  CreditTransaction,
  Customer,
  Employee,
  Expense,
  FuelCode,
  FuelDelivery,
  FuelPrice,
  FuelUsageEntry,
  Nozzle,
  NozzleReading,
  OtherProduct,
  OtherProductSale,
  ReconciliationPeriod,
  SavedSalesReport,
  Shift,
  ShiftPaymentBreakdown,
  ShiftType,
  Supplier,
  SupplierPayment,
  TankMeasurement,
  UserProfile,
  UserRole,
} from '@/types';

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'success' | 'error' | 'info' | 'warning';
}

interface PumpState {
  currentUser: UserProfile | null;
  toasts: ToastItem[];

  employees: Employee[];
  fuelPrices: FuelPrice[];
  nozzles: Nozzle[];
  shifts: Shift[];
  nozzleReadings: NozzleReading[];
  otherProducts: OtherProduct[];
  otherProductSales: OtherProductSale[];
  customers: Customer[];
  creditTransactions: CreditTransaction[];
  chittiEntries: ChittiEntry[];
  suppliers: Supplier[];
  deliveries: FuelDelivery[];
  supplierPayments: SupplierPayment[];
  fuelUsage: FuelUsageEntry[];
  tankMeasurements: TankMeasurement[];
  expenses: Expense[];
  movements: CashBankMovement[];
  reconciliationPeriods: ReconciliationPeriod[];
  auditLog: AuditLogEntry[];
  savedReports: SavedSalesReport[];

  // Auth & UI actions
  loginAs: (role: UserRole, email?: string) => void;
  logout: () => void;
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Operations
  addEmployee: (emp: Omit<Employee, 'id'>) => void;
  toggleEmployeeActive: (id: string) => void;
  removeEmployee: (id: string) => void;
  updateFuelPrice: (fuelCode: FuelCode, pricePerLitre: number) => void;
  openShift: (shiftType: ShiftType, employeeIds: string[], notes?: string) => string;
  updateShiftEmployees: (shiftId: string, employeeIds: string[]) => void;
  saveShiftDraft: (shiftId: string, payments: ShiftPaymentBreakdown, notes?: string) => void;
  closeShift: (shiftId: string, payments: ShiftPaymentBreakdown, notes?: string) => void;
  addNozzleReading: (input: {
    shiftId: string;
    nozzleId: string;
    openingReading?: number;
    closingReading: number;
    testLitres: number;
  }) => void;
  addOtherProductSale: (input: {
    shiftId: string;
    productId?: string;
    productName?: string;
    quantity: number;
    unitPrice?: number;
    paymentMethod: 'cash' | 'upi' | 'card' | 'credit';
  }) => void;

  // Credit & Chitti
  addCustomer: (c: Omit<Customer, 'id' | 'isActive'>) => string;
  recordCreditTx: (tx: Omit<CreditTransaction, 'id' | 'recordedBy' | 'txDate'>) => void;
  addChitti: (entry: Omit<ChittiEntry, 'id' | 'status' | 'createdAt' | 'recordedBy'>) => void;
  settleChitti: (id: string, mode: 'cash' | 'upi' | 'bank') => void;

  // Inventory & Deliveries
  recordDelivery: (d: Omit<FuelDelivery, 'id' | 'recordedBy' | 'supplierName'>) => void;
  recordSupplierPayment: (p: Omit<SupplierPayment, 'id' | 'recordedBy' | 'paymentDate'>) => void;
  recordFuelUsage: (u: Omit<FuelUsageEntry, 'id' | 'recordedBy' | 'createdAt'>) => void;
  recordTankMeasurement: (m: Omit<TankMeasurement, 'id' | 'recordedBy' | 'measuredAt'>) => void;

  // Expenses & Cash/Bank
  recordExpense: (e: Omit<Expense, 'id' | 'recordedBy'>) => void;
  softDeleteExpense: (id: string) => void;
  recordMovement: (m: Omit<CashBankMovement, 'id' | 'recordedBy' | 'movementAt' | 'approvalStatus'>) => void;
  updateMovementStatus: (id: string, status: 'approved' | 'flagged') => void;

  // Reconciliation
  createReconciliationPeriod: (periodLabel: string) => string;
  submitReconciliationActuals: (input: {
    periodId: string;
    actualCash: number;
    actualBank: number;
    actualPetrolLitres?: number;
    actualDieselLitres?: number;
    notes?: string;
    closePeriod: boolean;
  }) => void;

  // Reports
  saveCustomSalesReport: (
    input: Omit<SavedSalesReport, 'id' | 'syncedToSupabase' | 'createdBy' | 'createdAt'>
  ) => Promise<SavedSalesReport>;
}

const initialEmployees: Employee[] = [
  { id: 'emp-1', name: 'Rajesh Sharma', phone: '98201 44510', designation: 'Station Manager', isActive: true },
  { id: 'emp-2', name: 'Vikram Patel', phone: '98201 77821', designation: 'Senior Attendant', isActive: true },
  { id: 'emp-3', name: 'Suresh Yadav', phone: '97654 11209', designation: 'Nozzle Attendant', isActive: true },
  { id: 'emp-4', name: 'Mahesh Verma', phone: '99112 33045', designation: 'Nozzle Attendant', isActive: true },
  { id: 'emp-5', name: 'Deepak Nair', phone: '98901 66712', designation: 'Night Supervisor', isActive: true },
];

const initialPrices: FuelPrice[] = [
  { id: 'pr-1', fuelCode: 'PETROL', pricePerLitre: 103.44, effectiveFrom: '2026-11-01T00:00:00Z', createdBy: 'Arjun Mehta (Owner)' },
  { id: 'pr-2', fuelCode: 'DIESEL', pricePerLitre: 89.97, effectiveFrom: '2026-11-01T00:00:00Z', createdBy: 'Arjun Mehta (Owner)' },
  { id: 'pr-3', fuelCode: 'PETROL', pricePerLitre: 104.21, effectiveFrom: '2026-11-24T06:00:00Z', createdBy: 'Arjun Mehta (Owner)' },
  { id: 'pr-4', fuelCode: 'DIESEL', pricePerLitre: 90.45, effectiveFrom: '2026-11-24T06:00:00Z', createdBy: 'Arjun Mehta (Owner)' },
];

const initialNozzles: Nozzle[] = [
  { id: 'noz-p1', code: 'P-01', fuelCode: 'PETROL', currentMeter: 418920.5, isActive: true },
  { id: 'noz-d1', code: 'D-01', fuelCode: 'DIESEL', currentMeter: 641200.8, isActive: true },
];

const initialShifts: Shift[] = [
  {
    id: 'sh-101',
    shiftCode: 'SH-2611-27M',
    shiftDate: '2026-11-27',
    shiftType: 'Morning',
    status: 'reconciled',
    startedAt: '2026-11-27T06:00:00+05:30',
    endedAt: '2026-11-27T14:00:00+05:30',
    assignedEmployeeIds: ['emp-1', 'emp-2', 'emp-3'],
    payments: { cash: 194500, upi: 148200, card: 68400, credit: 42500, chitti: 8200 },
  },
  {
    id: 'sh-102',
    shiftCode: 'SH-2611-27E',
    shiftDate: '2026-11-27',
    shiftType: 'Evening',
    status: 'reconciled',
    startedAt: '2026-11-27T14:00:00+05:30',
    endedAt: '2026-11-27T22:00:00+05:30',
    assignedEmployeeIds: ['emp-1', 'emp-4'],
    payments: { cash: 212000, upi: 164800, card: 72100, credit: 28000, chitti: 0 },
  },
  {
    id: 'sh-103',
    shiftCode: 'SH-2611-28M',
    shiftDate: '2026-11-28',
    shiftType: 'Morning',
    status: 'closed',
    startedAt: '2026-11-28T06:00:00+05:30',
    endedAt: '2026-11-28T14:00:00+05:30',
    assignedEmployeeIds: ['emp-1', 'emp-2', 'emp-3'],
    payments: { cash: 205400, upi: 171900, card: 64200, credit: 35600, chitti: 6500 },
  },
  {
    id: 'sh-104',
    shiftCode: 'SH-2611-28E',
    shiftDate: '2026-11-28',
    shiftType: 'Evening',
    status: 'closed',
    startedAt: '2026-11-28T14:00:00+05:30',
    endedAt: '2026-11-28T22:00:00+05:30',
    assignedEmployeeIds: ['emp-4', 'emp-5'],
    payments: { cash: 188200, upi: 159000, card: 58900, credit: 19400, chitti: 4200 },
  },
  {
    id: 'sh-105',
    shiftCode: 'SH-2611-29M',
    shiftDate: '2026-11-29',
    shiftType: 'Morning',
    status: 'open',
    startedAt: '2026-11-29T06:00:00+05:30',
    assignedEmployeeIds: ['emp-1', 'emp-2', 'emp-3'],
    payments: { cash: 92400, upi: 78500, card: 31200, credit: 14500, chitti: 3100 },
    notes: 'Active Sunday morning shift',
  },
];

const initialReadings: NozzleReading[] = [
  { id: 'nr-1', shiftId: 'sh-103', nozzleCode: 'P-01', fuelCode: 'PETROL', openingReading: 416840.5, closingReading: 417920.5, testLitres: 5, appliedPrice: 104.21, recordedBy: 'Rajesh Sharma', createdAt: '2026-11-28T14:00:00+05:30' },
  { id: 'nr-2', shiftId: 'sh-103', nozzleCode: 'P-02', fuelCode: 'PETROL', openingReading: 390510.25, closingReading: 391490.25, testLitres: 0, appliedPrice: 104.21, recordedBy: 'Rajesh Sharma', createdAt: '2026-11-28T14:00:00+05:30' },
  { id: 'nr-3', shiftId: 'sh-103', nozzleCode: 'D-01', fuelCode: 'DIESEL', openingReading: 638100.8, closingReading: 639750.8, testLitres: 5, appliedPrice: 90.45, recordedBy: 'Rajesh Sharma', createdAt: '2026-11-28T14:00:00+05:30' },
  { id: 'nr-4', shiftId: 'sh-103', nozzleCode: 'D-02', fuelCode: 'DIESEL', openingReading: 587110.0, closingReading: 588260.0, testLitres: 0, appliedPrice: 90.45, recordedBy: 'Rajesh Sharma', createdAt: '2026-11-28T14:00:00+05:30' },
  { id: 'nr-5', shiftId: 'sh-104', nozzleCode: 'P-01', fuelCode: 'PETROL', openingReading: 417920.5, closingReading: 418920.5, testLitres: 0, appliedPrice: 104.21, recordedBy: 'Deepak Nair', createdAt: '2026-11-28T22:00:00+05:30' },
  { id: 'nr-6', shiftId: 'sh-104', nozzleCode: 'P-02', fuelCode: 'PETROL', openingReading: 391490.25, closingReading: 392410.25, testLitres: 0, appliedPrice: 104.21, recordedBy: 'Deepak Nair', createdAt: '2026-11-28T22:00:00+05:30' },
  { id: 'nr-7', shiftId: 'sh-104', nozzleCode: 'D-01', fuelCode: 'DIESEL', openingReading: 639750.8, closingReading: 641200.8, testLitres: 0, appliedPrice: 90.45, recordedBy: 'Deepak Nair', createdAt: '2026-11-28T22:00:00+05:30' },
  { id: 'nr-8', shiftId: 'sh-104', nozzleCode: 'D-02', fuelCode: 'DIESEL', openingReading: 588260.0, closingReading: 589310.0, testLitres: 0, appliedPrice: 90.45, recordedBy: 'Deepak Nair', createdAt: '2026-11-28T22:00:00+05:30' },
];

const initialOtherProducts: OtherProduct[] = [
  { id: 'op-1', sku: 'LUB-20W40', name: 'Servo 4T 20W-40 Engine Oil (1L)', category: 'Lubricants', unitPrice: 385, stockQty: 48 },
  { id: 'op-2', sku: 'LUB-15W40', name: 'Mak Diesel Turbo 15W-40 (5L)', category: 'Lubricants', unitPrice: 1680, stockQty: 19 },
  { id: 'op-3', sku: 'COOL-1L', name: 'Radiator Coolant Concentrate (1L)', category: 'Coolants', unitPrice: 290, stockQty: 32 },
  { id: 'op-4', sku: 'DEF-20L', name: 'AdBlue DEF Diesel Exhaust Fluid (20L)', category: 'Additives', unitPrice: 1150, stockQty: 14 },
];

const initialOtherProductSales: OtherProductSale[] = [
  { id: 'ops-1', shiftId: 'sh-103', productId: 'op-1', productName: 'Servo 4T 20W-40 Engine Oil (1L)', quantity: 4, unitPrice: 385, paymentMethod: 'cash', recordedBy: 'Rajesh Sharma', createdAt: '2026-11-28T11:20:00+05:30' },
  { id: 'ops-2', shiftId: 'sh-104', productId: 'op-4', productName: 'AdBlue DEF Diesel Exhaust Fluid (20L)', quantity: 2, unitPrice: 1150, paymentMethod: 'upi', recordedBy: 'Deepak Nair', createdAt: '2026-11-28T18:45:00+05:30' },
  { id: 'ops-3', shiftId: 'sh-105', productId: 'op-2', productName: 'Mak Diesel Turbo 15W-40 (5L)', quantity: 1, unitPrice: 1680, paymentMethod: 'cash', recordedBy: 'Rajesh Sharma', createdAt: '2026-11-29T09:10:00+05:30' },
];

const initialCustomers: Customer[] = [
  { id: 'cust-1', name: 'Kaveri Logistics Pvt Ltd', phone: '98220 11002', vehicleNumbers: 'MH-12-TR-4401, MH-12-TR-4402', creditLimit: 250000, isActive: true },
  { id: 'cust-2', name: 'Sai Krupa Earthmovers', phone: '98500 34912', vehicleNumbers: 'MH-14-EX-8821', creditLimit: 150000, isActive: true },
  { id: 'cust-3', name: 'Narmada Agro Transports', phone: '97631 20984', vehicleNumbers: 'MH-12-AG-1904, MH-12-AG-1908', creditLimit: 100000, isActive: true },
  { id: 'cust-4', name: 'Metro Builders & RMC', phone: '99230 77810', vehicleNumbers: 'MH-12-CM-7731', creditLimit: 200000, isActive: true },
];

const initialCreditTx: CreditTransaction[] = [
  { id: 'ctx-1', customerId: 'cust-1', shiftId: 'sh-101', txType: 'issue', amount: 86500, description: 'Diesel fleet refuel (3 trucks)', txDate: '2026-11-20T10:15:00+05:30', recordedBy: 'Rajesh Sharma' },
  { id: 'ctx-2', customerId: 'cust-1', shiftId: 'sh-103', txType: 'issue', amount: 35600, description: 'Diesel 393.5 L @ ₹90.45', txDate: '2026-11-28T09:30:00+05:30', recordedBy: 'Rajesh Sharma' },
  { id: 'ctx-3', customerId: 'cust-1', txType: 'repayment', paymentMode: 'bank', amount: 45000, description: 'NEFT Ref #UTR9920144', txDate: '2026-11-28T16:00:00+05:30', recordedBy: 'Arjun Mehta' },
  { id: 'ctx-4', customerId: 'cust-2', shiftId: 'sh-102', txType: 'issue', amount: 64200, description: 'Excavator barrel diesel', txDate: '2026-11-12T15:20:00+05:30', recordedBy: 'Rajesh Sharma' },
  { id: 'ctx-5', customerId: 'cust-3', shiftId: 'sh-104', txType: 'issue', amount: 19400, description: 'Tractor & tempo diesel', txDate: '2026-11-28T19:10:00+05:30', recordedBy: 'Deepak Nair' },
  { id: 'ctx-6', customerId: 'cust-3', txType: 'repayment', paymentMode: 'cash', amount: 10000, description: 'Cash settlement at counter', txDate: '2026-11-29T08:40:00+05:30', recordedBy: 'Rajesh Sharma' },
  { id: 'ctx-7', customerId: 'cust-4', shiftId: 'sh-105', txType: 'issue', amount: 14500, description: 'Transit mixer diesel', txDate: '2026-11-29T08:15:00+05:30', recordedBy: 'Rajesh Sharma' },
];

const initialChitti: ChittiEntry[] = [
  { id: 'ch-1', shiftId: 'sh-103', referenceNo: 'CHT-2026-081', partyName: 'Shree Ganesh Travels', amount: 6500, status: 'open', notes: 'Driver slip #81 — owner verification pending', createdAt: '2026-11-28T11:45:00+05:30', recordedBy: 'Rajesh Sharma' },
  { id: 'ch-2', shiftId: 'sh-104', referenceNo: 'CHT-2026-082', partyName: 'Local Municipal Tanker', amount: 4200, status: 'open', notes: 'Signed ward chitti #412', createdAt: '2026-11-28T17:30:00+05:30', recordedBy: 'Deepak Nair' },
  { id: 'ch-3', shiftId: 'sh-105', referenceNo: 'CHT-2026-083', partyName: 'Om Sai Borewells', amount: 3100, status: 'open', notes: 'Rig diesel slip', createdAt: '2026-11-29T07:50:00+05:30', recordedBy: 'Rajesh Sharma' },
];

const initialSuppliers: Supplier[] = [
  { id: 'sup-1', name: 'IndianOil Corporation (IOCL) Depot', contactInfo: 'Depot Desk: 020-2712-4400' },
  { id: 'sup-2', name: 'Bharat Petroleum (BPCL) Terminal', contactInfo: 'Terminal Dispatch: 020-2589-1120' },
];

const initialDeliveries: FuelDelivery[] = [
  {
    id: 'del-1',
    supplierId: 'sup-1',
    supplierName: 'IndianOil Corporation (IOCL) Depot',
    invoiceNo: 'IOCL-INV-88412',
    deliveryDatetime: '2026-11-26T07:30:00+05:30',
    petrolLitres: 8000,
    petrolRate: 97.8,
    dieselLitres: 12000,
    dieselRate: 84.9,
    totalInvoiceValue: 1801200,
    amountPaid: 1801200,
    paymentMethod: 'bank',
    recordedBy: 'Arjun Mehta',
  },
  {
    id: 'del-2',
    supplierId: 'sup-1',
    supplierName: 'IndianOil Corporation (IOCL) Depot',
    invoiceNo: 'IOCL-INV-88695',
    deliveryDatetime: '2026-11-28T11:00:00+05:30',
    petrolLitres: 6000,
    petrolRate: 97.8,
    dieselLitres: 10000,
    dieselRate: 84.9,
    totalInvoiceValue: 1435800,
    amountPaid: 1000000,
    paymentMethod: 'mixed',
    recordedBy: 'Rajesh Sharma',
  },
];

const initialSupplierPayments: SupplierPayment[] = [
  { id: 'sp-1', supplierId: 'sup-1', deliveryId: 'del-2', amount: 200000, paymentSource: 'bank', paymentDate: '2026-11-29T09:00:00+05:30', referenceNo: 'RTGS-449012', recordedBy: 'Arjun Mehta' },
];

const initialFuelUsage: FuelUsageEntry[] = [
  { id: 'fu-1', shiftId: 'sh-103', fuelCode: 'PETROL', usageType: 'test', litres: 5, notes: '5L calibration jar test — returned to tank', createdAt: '2026-11-28T06:30:00+05:30', recordedBy: 'Rajesh Sharma' },
  { id: 'fu-2', shiftId: 'sh-103', fuelCode: 'DIESEL', usageType: 'generator', litres: 18.5, notes: 'DG Set 2.5 hrs during MSEB outage', createdAt: '2026-11-28T12:15:00+05:30', recordedBy: 'Rajesh Sharma' },
];

const initialTankMeasurements: TankMeasurement[] = [
  { id: 'tm-1', measuredAt: '2026-11-28T22:15:00+05:30', petrolMeasuredLitres: 11845.0, dieselMeasuredLitres: 17420.0, notes: 'ATG Dipstick check after Evening shift', recordedBy: 'Deepak Nair' },
];

const initialExpenses: Expense[] = [
  { id: 'exp-1', shiftId: 'sh-103', expenseDate: '2026-11-28', category: 'Electricity & DG', amount: 4200, paymentSource: 'bank', description: 'MSEB partial bill & inverter service', recordedBy: 'Rajesh Sharma' },
  { id: 'exp-2', shiftId: 'sh-103', expenseDate: '2026-11-28', category: 'Staff Tea & Welfare', amount: 680, paymentSource: 'cash', description: 'Morning & evening shift refreshments', recordedBy: 'Rajesh Sharma' },
  { id: 'exp-3', shiftId: 'sh-104', expenseDate: '2026-11-28', category: 'Maintenance', amount: 1850, paymentSource: 'cash', description: 'Nozzle P-02 hose swivel replacement', recordedBy: 'Deepak Nair' },
  { id: 'exp-4', shiftId: 'sh-105', expenseDate: '2026-11-29', category: 'Stationery & Supplies', amount: 450, paymentSource: 'upi', description: 'Thermal printer billing rolls (10 pack)', recordedBy: 'Rajesh Sharma' },
];

const initialMovements: CashBankMovement[] = [
  { id: 'mov-1', shiftId: 'sh-103', movementType: 'bank_deposit', sourceAccount: 'cash', amount: 180000, recipient: 'HDFC Current A/C', purpose: 'Daily cash safe deposit', referenceNo: 'DEP-2811-01', approvalStatus: 'approved', movementAt: '2026-11-28T15:30:00+05:30', recordedBy: 'Rajesh Sharma' },
  { id: 'mov-2', shiftId: 'sh-104', movementType: 'owner_collection', sourceAccount: 'cash', amount: 85000, recipient: 'Arjun Mehta (Owner)', purpose: 'Owner cash collection from safe', referenceNo: 'OWN-2811-01', approvalStatus: 'approved', movementAt: '2026-11-28T21:45:00+05:30', recordedBy: 'Deepak Nair' },
  { id: 'mov-3', shiftId: 'sh-104', movementType: 'employee_advance', sourceAccount: 'cash', amount: 5000, recipient: 'Suresh Yadav', purpose: 'Medical advance (deduct from Dec salary)', referenceNo: 'ADV-2811-01', approvalStatus: 'approved', movementAt: '2026-11-28T18:10:00+05:30', recordedBy: 'Rajesh Sharma' },
  { id: 'mov-4', shiftId: 'sh-105', movementType: 'withdrawal', sourceAccount: 'cash', amount: 12000, recipient: 'Unassigned Courier', purpose: 'Urgent spare parts cash advance', referenceNo: 'WDR-2911-01', approvalStatus: 'pending', movementAt: '2026-11-29T09:30:00+05:30', recordedBy: 'Rajesh Sharma' },
];

const initialReconPeriods: ReconciliationPeriod[] = [
  {
    id: 'rec-1',
    periodLabel: 'Load #88695 Cycle (27 Nov — Current)',
    openedAt: '2026-11-27T06:00:00+05:30',
    openingCash: 45000,
    openingBank: 1850000,
    openingPetrolLitres: 9850,
    openingDieselLitres: 13200,
    actualCash: 62500,
    actualBank: 1478000,
    actualPetrolLitres: 11845,
    actualDieselLitres: 17420,
    status: 'investigating',
    notes: 'Awaiting owner review on ₹12,000 pending withdrawal & 35L petrol dip variance.',
  },
  {
    id: 'rec-prev-1',
    periodLabel: 'Week 47 Cycle (18 Nov – 26 Nov)',
    openedAt: '2026-11-18T06:00:00+05:30',
    closedAt: '2026-11-26T22:00:00+05:30',
    openingCash: 38000,
    openingBank: 1620000,
    openingPetrolLitres: 8400,
    openingDieselLitres: 11500,
    actualCash: 45000,
    actualBank: 1850000,
    actualPetrolLitres: 9850,
    actualDieselLitres: 13200,
    status: 'closed',
    notes: 'Verified and closed with ₹0 cash variance.',
  },
  {
    id: 'rec-prev-2',
    periodLabel: 'October Month-End Audit (Oct 2026)',
    openedAt: '2026-10-01T06:00:00+05:30',
    closedAt: '2026-10-31T22:00:00+05:30',
    openingCash: 41000,
    openingBank: 1410000,
    openingPetrolLitres: 10200,
    openingDieselLitres: 14800,
    actualCash: 38000,
    actualBank: 1620000,
    actualPetrolLitres: 8400,
    actualDieselLitres: 11500,
    status: 'closed',
    notes: 'Monthly audit signed off by Owner.',
  },
  {
    id: 'rec-prev-3',
    periodLabel: 'September Month-End Audit (Sep 2026)',
    openedAt: '2026-09-01T06:00:00+05:30',
    closedAt: '2026-09-30T22:00:00+05:30',
    openingCash: 35000,
    openingBank: 1290000,
    openingPetrolLitres: 9100,
    openingDieselLitres: 12900,
    actualCash: 41000,
    actualBank: 1410000,
    actualPetrolLitres: 10200,
    actualDieselLitres: 14800,
    status: 'closed',
    notes: 'Minor 12L evaporation allowance noted.',
  },
];

const initialAuditLog: AuditLogEntry[] = [
  { id: 'aud-1', tableName: 'fuel_prices', recordId: 'pr-3', action: 'INSERT', summary: 'Updated Petrol price to ₹104.21/L effective 24/11/2026', performedBy: 'Arjun Mehta (Owner)', performedAt: '2026-11-24T06:00:00+05:30' },
  { id: 'aud-2', tableName: 'shifts', recordId: 'sh-103', action: 'UPDATE', summary: 'Closed shift SH-2611-28M with ₹4,77,100 collections', performedBy: 'Rajesh Sharma', performedAt: '2026-11-28T14:05:00+05:30' },
  { id: 'aud-3', tableName: 'cash_bank_movements', recordId: 'mov-2', action: 'INSERT', summary: 'Owner cash collection ₹85,000 by Arjun Mehta', performedBy: 'Deepak Nair', performedAt: '2026-11-28T21:45:00+05:30' },
];

const USE_SAMPLE_DATA = import.meta.env.DEV && import.meta.env.VITE_CLEAN_START !== 'true';

const cleanNozzles: Nozzle[] = [
  { id: 'noz-p1', code: 'P-01', fuelCode: 'PETROL', currentMeter: 0, isActive: true },
  { id: 'noz-d1', code: 'D-01', fuelCode: 'DIESEL', currentMeter: 0, isActive: true },
];

const cleanReconPeriods: ReconciliationPeriod[] = [
  {
    id: 'rec-initial',
    periodLabel: 'Initial Audit Period',
    openedAt: new Date().toISOString(),
    openingCash: 0,
    openingBank: 0,
    openingPetrolLitres: 0,
    openingDieselLitres: 0,
    status: 'open',
    notes: '',
  },
];

export const usePumpStore = create<PumpState>((set, get) => ({
  currentUser: {
    id: 'usr-admin',
    email: 'owner@omegafuels.in',
    fullName: USE_SAMPLE_DATA ? 'Arjun Mehta' : 'Station Owner',
    role: 'admin',
    avatarInitials: USE_SAMPLE_DATA ? 'AM' : 'OF',
  },
  toasts: [],

  employees: USE_SAMPLE_DATA ? initialEmployees : [],
  fuelPrices: USE_SAMPLE_DATA ? initialPrices : [],
  nozzles: USE_SAMPLE_DATA ? initialNozzles : cleanNozzles,
  shifts: USE_SAMPLE_DATA ? initialShifts : [],
  nozzleReadings: USE_SAMPLE_DATA ? initialReadings : [],
  otherProducts: USE_SAMPLE_DATA ? initialOtherProducts : [],
  otherProductSales: USE_SAMPLE_DATA ? initialOtherProductSales : [],
  customers: USE_SAMPLE_DATA ? initialCustomers : [],
  creditTransactions: USE_SAMPLE_DATA ? initialCreditTx : [],
  chittiEntries: USE_SAMPLE_DATA ? initialChitti : [],
  suppliers: initialSuppliers,
  deliveries: USE_SAMPLE_DATA ? initialDeliveries : [],
  supplierPayments: USE_SAMPLE_DATA ? initialSupplierPayments : [],
  fuelUsage: USE_SAMPLE_DATA ? initialFuelUsage : [],
  tankMeasurements: USE_SAMPLE_DATA ? initialTankMeasurements : [],
  expenses: USE_SAMPLE_DATA ? initialExpenses : [],
  movements: USE_SAMPLE_DATA ? initialMovements : [],
  reconciliationPeriods: USE_SAMPLE_DATA ? initialReconPeriods : cleanReconPeriods,
  auditLog: USE_SAMPLE_DATA ? initialAuditLog : [],
  savedReports: [],

  loginAs: (role, email) => {
    const profile: UserProfile =
      role === 'admin'
        ? {
            id: 'usr-admin',
            email: email || 'arjun@omegafuels.in',
            fullName: 'Arjun Mehta',
            role: 'admin',
            avatarInitials: 'AM',
          }
        : {
            id: 'usr-manager',
            email: email || 'rajesh@omegafuels.in',
            fullName: 'Rajesh Sharma',
            role: 'manager',
            avatarInitials: 'RS',
          };
    set({ currentUser: profile });
    get().pushToast({
      title: `Signed in as ${profile.fullName}`,
      description: `Role: ${role.toUpperCase()}`,
      variant: 'success',
    });
  },

  logout: () => set({ currentUser: null }),

  pushToast: (toast) => {
    const id = uid();
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 4200);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  addEmployee: (emp) => {
    const id = `emp-${uid()}`;
    set((s) => ({
      employees: [...s.employees, { ...emp, id }],
      auditLog: [
        {
          id: `aud-${uid()}`,
          tableName: 'employees',
          recordId: id,
          action: 'INSERT',
          summary: `Added employee ${emp.name} (${emp.designation})`,
          performedBy: s.currentUser?.fullName || 'System',
          performedAt: new Date().toISOString(),
        },
        ...s.auditLog,
      ],
    }));
    get().pushToast({ title: 'Employee added', description: emp.name, variant: 'success' });
  },

  toggleEmployeeActive: (id) =>
    set((s) => ({
      employees: s.employees.map((e) => (e.id === id ? { ...e, isActive: !e.isActive } : e)),
    })),

  removeEmployee: (id) => {
    const target = get().employees.find((e) => e.id === id);
    if (!target) return;
    set((s) => ({
      employees: s.employees.filter((e) => e.id !== id),
      auditLog: [
        {
          id: `aud-${uid()}`,
          tableName: 'employees',
          recordId: id,
          action: 'SOFT_DELETE',
          summary: `Removed staff member ${target.name} (${target.designation})`,
          performedBy: s.currentUser?.fullName || 'Admin',
          performedAt: new Date().toISOString(),
        },
        ...s.auditLog,
      ],
    }));
    get().pushToast({ title: 'Staff member removed', description: target.name, variant: 'warning' });
  },

  updateFuelPrice: (fuelCode, pricePerLitre) => {
    const id = `pr-${uid()}`;
    const by = get().currentUser?.fullName || 'Admin';
    set((s) => ({
      fuelPrices: [
        ...s.fuelPrices,
        { id, fuelCode, pricePerLitre, effectiveFrom: new Date().toISOString(), createdBy: by },
      ],
      auditLog: [
        {
          id: `aud-${uid()}`,
          tableName: 'fuel_prices',
          recordId: id,
          action: 'INSERT',
          summary: `New ${fuelCode} price ₹${pricePerLitre.toFixed(2)}/L (historical shifts untouched)`,
          performedBy: by,
          performedAt: new Date().toISOString(),
        },
        ...s.auditLog,
      ],
    }));
    get().pushToast({
      title: `${fuelCode} price updated`,
      description: `₹${pricePerLitre.toFixed(2)}/L applies to future readings only`,
      variant: 'success',
    });
  },

  openShift: (shiftType, assignedEmployeeIds, notes) => {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10);
    const code = `SH-${dateStr.slice(2, 4)}${dateStr.slice(5, 7)}-${dateStr.slice(8, 10)}${shiftType[0]}-${Math.floor(Math.random() * 90 + 10)}`;
    const id = `sh-${uid()}`;
    const newShift: Shift = {
      id,
      shiftCode: code,
      shiftDate: dateStr,
      shiftType,
      status: 'open',
      startedAt: now.toISOString(),
      assignedEmployeeIds,
      payments: { cash: 0, upi: 0, card: 0, credit: 0, chitti: 0, chittiSource: 'cash' },
      notes,
    };
    set((s) => ({
      shifts: [newShift, ...s.shifts],
      auditLog: [
        {
          id: `aud-${uid()}`,
          tableName: 'shifts',
          recordId: id,
          action: 'INSERT',
          summary: `Opened ${shiftType} shift ${code}`,
          performedBy: s.currentUser?.fullName || 'Manager',
          performedAt: now.toISOString(),
        },
        ...s.auditLog,
      ],
    }));
    void syncShiftToSupabase(newShift);
    get().pushToast({ title: 'Shift opened', description: code, variant: 'success' });
    return id;
  },

  updateShiftEmployees: (shiftId, employeeIds) => {
    set((s) => ({
      shifts: s.shifts.map((sh) => (sh.id === shiftId ? { ...sh, assignedEmployeeIds: employeeIds } : sh)),
    }));
    get().pushToast({ title: 'Shift staff updated', variant: 'info' });
  },

  saveShiftDraft: (shiftId, payments, notes) => {
    const now = new Date().toISOString();
    set((s) => ({
      shifts: s.shifts.map((sh) =>
        sh.id === shiftId ? { ...sh, payments, notes: notes ?? sh.notes } : sh
      ),
      auditLog: [
        {
          id: `aud-${uid()}`,
          tableName: 'shifts',
          recordId: shiftId,
          action: 'UPDATE',
          summary: `Saved shift progress (Cash ₹${payments.cash}, UPI ₹${payments.upi}, Chitti ₹${payments.chitti})`,
          performedBy: s.currentUser?.fullName || 'Manager',
          performedAt: now,
        },
        ...s.auditLog,
      ],
    }));
    const updated = get().shifts.find((sh) => sh.id === shiftId);
    if (updated) void syncShiftToSupabase(updated);
    get().pushToast({ title: 'Shift progress saved', variant: 'success' });
  },

  closeShift: (shiftId, payments, notes) => {
    const now = new Date().toISOString();
    set((s) => ({
      shifts: s.shifts.map((sh) =>
        sh.id === shiftId
          ? { ...sh, status: 'closed', endedAt: now, payments, notes: notes ?? sh.notes }
          : sh
      ),
      auditLog: [
        {
          id: `aud-${uid()}`,
          tableName: 'shifts',
          recordId: shiftId,
          action: 'UPDATE',
          summary: `Closed shift with Cash ₹${payments.cash}, UPI ₹${payments.upi}, Card ₹${payments.card}, Chitti ₹${payments.chitti}`,
          performedBy: s.currentUser?.fullName || 'Manager',
          performedAt: now,
        },
        ...s.auditLog,
      ],
    }));
    const closed = get().shifts.find((sh) => sh.id === shiftId);
    if (closed) void syncShiftToSupabase(closed);
    get().pushToast({ title: 'Shift closed & locked', variant: 'success' });
  },

  addNozzleReading: ({ shiftId, nozzleId, openingReading, closingReading, testLitres }) => {
    const state = get();
    const nozzle = state.nozzles.find((n) => n.id === nozzleId);
    if (!nozzle) return;
    const openVal = openingReading ?? nozzle.currentMeter;
    if (closingReading < openVal) {
      state.pushToast({
        title: 'Invalid meter reading',
        description: 'Closing reading cannot be less than opening meter.',
        variant: 'error',
      });
      return;
    }
    const latestPrice = [...state.fuelPrices]
      .filter((p) => p.fuelCode === nozzle.fuelCode)
      .sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))[0];
    const appliedPrice = latestPrice?.pricePerLitre ?? 100;
    const id = `nr-${uid()}`;
    const by = state.currentUser?.fullName || 'Manager';
    const now = new Date().toISOString();
    const netLitres = closingReading - openVal - testLitres;

    const reading: NozzleReading = {
      id,
      shiftId,
      nozzleCode: nozzle.code,
      fuelCode: nozzle.fuelCode,
      openingReading: openVal,
      closingReading,
      testLitres,
      appliedPrice,
      recordedBy: by,
      createdAt: now,
    };

    set((s) => ({
      nozzleReadings: [reading, ...s.nozzleReadings],
      nozzles: s.nozzles.map((n) => (n.id === nozzleId ? { ...n, currentMeter: closingReading } : n)),
      auditLog: [
        {
          id: `aud-${uid()}`,
          tableName: 'nozzle_readings',
          recordId: id,
          action: 'INSERT',
          summary: `Recorded ${nozzle.code}: ${netLitres.toFixed(2)} L @ ₹${appliedPrice}`,
          performedBy: by,
          performedAt: now,
        },
        ...s.auditLog,
      ],
    }));
    void syncNozzleReadingToSupabase(reading);
    state.pushToast({
      title: `Nozzle ${nozzle.code} reading saved`,
      description: `Net ${netLitres.toFixed(2)} L recorded`,
      variant: 'success',
    });
  },

  addOtherProductSale: ({ shiftId, productId, productName, quantity, unitPrice, paymentMethod }) => {
    const state = get();
    const prod = productId ? state.otherProducts.find((p) => p.id === productId) : undefined;
    const resolvedName = (productName?.trim() || prod?.name || '').trim();
    if (!resolvedName) return;
    const price = unitPrice ?? prod?.unitPrice ?? 0;
    const id = `ops-${uid()}`;
    const now = new Date().toISOString();
    const by = state.currentUser?.fullName || 'Manager';

    set((s) => ({
      otherProductSales: [
        {
          id,
          shiftId,
          productId: prod?.id ?? 'custom',
          productName: resolvedName,
          quantity,
          unitPrice: price,
          paymentMethod,
          recordedBy: by,
          createdAt: now,
        },
        ...s.otherProductSales,
      ],
      otherProducts: prod
        ? s.otherProducts.map((p) =>
            p.id === prod.id ? { ...p, stockQty: Math.max(0, p.stockQty - quantity) } : p
          )
        : s.otherProducts,
    }));
    const latestSale = get().otherProductSales[0];
    if (latestSale) void syncProductSaleToSupabase(latestSale);
    state.pushToast({ title: 'Product sale recorded', description: `${quantity} × ${resolvedName}`, variant: 'success' });
  },

  addCustomer: (c) => {
    const id = `cust-${uid()}`;
    set((s) => ({ customers: [...s.customers, { ...c, id, isActive: true }] }));
    get().pushToast({ title: 'Customer added to Credit Book', description: c.name, variant: 'success' });
    return id;
  },

  recordCreditTx: (tx) => {
    const id = `ctx-${uid()}`;
    const by = get().currentUser?.fullName || 'Manager';
    const now = new Date().toISOString();
    set((s) => ({
      creditTransactions: [
        { ...tx, id, recordedBy: by, txDate: now },
        ...s.creditTransactions,
      ],
      auditLog: [
        {
          id: `aud-${uid()}`,
          tableName: 'credit_transactions',
          recordId: id,
          action: tx.txType === 'reversal' ? 'REVERSAL' : 'INSERT',
          summary: `Credit ${tx.txType} ₹${tx.amount} (${tx.paymentMode || 'receivable'})`,
          performedBy: by,
          performedAt: now,
        },
        ...s.auditLog,
      ],
    }));
    get().pushToast({
      title: tx.txType === 'issue' ? 'Credit issued' : 'Credit repayment recorded',
      description: `₹${tx.amount.toLocaleString('en-IN')}`,
      variant: 'success',
    });
  },

  addChitti: (entry) => {
    const id = `ch-${uid()}`;
    const by = get().currentUser?.fullName || 'Manager';
    const now = new Date().toISOString();
    set((s) => ({
      chittiEntries: [
        { ...entry, id, status: 'open', createdAt: now, recordedBy: by },
        ...s.chittiEntries,
      ],
    }));
    get().pushToast({ title: 'Chitti entry recorded', description: `${entry.referenceNo} — ${entry.partyName}`, variant: 'info' });
  },

  settleChitti: (id, mode) => {
    const now = new Date().toISOString();
    set((s) => ({
      chittiEntries: s.chittiEntries.map((c) =>
        c.id === id ? { ...c, status: 'settled', settledMode: mode, settledAt: now } : c
      ),
    }));
    get().pushToast({ title: 'Chitti settled', description: `Marked settled via ${mode.toUpperCase()}`, variant: 'success' });
  },

  recordDelivery: (d) => {
    const state = get();
    const sup = state.suppliers.find((x) => x.id === d.supplierId);
    const id = `del-${uid()}`;
    const by = state.currentUser?.fullName || 'Manager';
    set((s) => ({
      deliveries: [{ ...d, id, supplierName: sup?.name || 'Supplier', recordedBy: by }, ...s.deliveries],
      auditLog: [
        {
          id: `aud-${uid()}`,
          tableName: 'fuel_deliveries',
          recordId: id,
          action: 'INSERT',
          summary: `Delivery ${d.invoiceNo}: +${d.petrolLitres}L Petrol, +${d.dieselLitres}L Diesel (Paid ₹${d.amountPaid})`,
          performedBy: by,
          performedAt: new Date().toISOString(),
        },
        ...s.auditLog,
      ],
    }));
    state.pushToast({ title: 'Fuel delivery recorded', description: d.invoiceNo, variant: 'success' });
  },

  recordSupplierPayment: (p) => {
    const id = `sp-${uid()}`;
    const by = get().currentUser?.fullName || 'Admin';
    const now = new Date().toISOString();
    set((s) => ({
      supplierPayments: [{ ...p, id, recordedBy: by, paymentDate: now }, ...s.supplierPayments],
    }));
    get().pushToast({ title: 'Supplier payment recorded', description: `₹${p.amount.toLocaleString('en-IN')}`, variant: 'success' });
  },

  recordFuelUsage: (u) => {
    const id = `fu-${uid()}`;
    const by = get().currentUser?.fullName || 'Manager';
    const now = new Date().toISOString();
    set((s) => ({
      fuelUsage: [{ ...u, id, recordedBy: by, createdAt: now }, ...s.fuelUsage],
    }));
    get().pushToast({
      title: 'Internal fuel usage logged',
      description: `${u.litres}L ${u.fuelCode} (${u.usageType}) — stock reduced, not counted as sale`,
      variant: 'info',
    });
  },

  recordTankMeasurement: (m) => {
    const id = `tm-${uid()}`;
    const by = get().currentUser?.fullName || 'Manager';
    const now = new Date().toISOString();
    set((s) => ({
      tankMeasurements: [{ ...m, id, recordedBy: by, measuredAt: now }, ...s.tankMeasurements],
    }));
    get().pushToast({ title: 'Tank dip measurement saved', variant: 'success' });
  },

  recordExpense: (e) => {
    const id = `exp-${uid()}`;
    const by = get().currentUser?.fullName || 'Manager';
    set((s) => ({
      expenses: [{ ...e, id, recordedBy: by }, ...s.expenses],
      auditLog: [
        {
          id: `aud-${uid()}`,
          tableName: 'expenses',
          recordId: id,
          action: 'INSERT',
          summary: `Expense ₹${e.amount} (${e.category}) via ${e.paymentSource}`,
          performedBy: by,
          performedAt: new Date().toISOString(),
        },
        ...s.auditLog,
      ],
    }));
    get().pushToast({ title: 'Expense recorded', description: `${e.category} — ₹${e.amount}`, variant: 'success' });
  },

  softDeleteExpense: (id) => {
    const by = get().currentUser?.fullName || 'Admin';
    set((s) => ({
      expenses: s.expenses.map((e) => (e.id === id ? { ...e, isDeleted: true } : e)),
      auditLog: [
        {
          id: `aud-${uid()}`,
          tableName: 'expenses',
          recordId: id,
          action: 'SOFT_DELETE',
          summary: `Soft-deleted expense ${id} (preserved in audit history)`,
          performedBy: by,
          performedAt: new Date().toISOString(),
        },
        ...s.auditLog,
      ],
    }));
    get().pushToast({ title: 'Expense reversed (soft-deleted)', variant: 'warning' });
  },

  recordMovement: (m) => {
    const id = `mov-${uid()}`;
    const by = get().currentUser?.fullName || 'Manager';
    const now = new Date().toISOString();
    const approvalStatus = m.movementType === 'withdrawal' && m.amount > 10000 ? 'pending' : 'approved';
    set((s) => ({
      movements: [{ ...m, id, recordedBy: by, movementAt: now, approvalStatus }, ...s.movements],
      auditLog: [
        {
          id: `aud-${uid()}`,
          tableName: 'cash_bank_movements',
          recordId: id,
          action: 'INSERT',
          summary: `${m.movementType} ₹${m.amount} (${m.sourceAccount}) → ${m.recipient}`,
          performedBy: by,
          performedAt: now,
        },
        ...s.auditLog,
      ],
    }));
    get().pushToast({
      title: 'Cash/Bank movement recorded',
      description: approvalStatus === 'pending' ? 'Flagged for owner approval (>₹10,000)' : `₹${m.amount.toLocaleString('en-IN')}`,
      variant: approvalStatus === 'pending' ? 'warning' : 'success',
    });
  },

  updateMovementStatus: (id, status) =>
    set((s) => ({
      movements: s.movements.map((m) => (m.id === id ? { ...m, approvalStatus: status } : m)),
    })),

  createReconciliationPeriod: (periodLabel) => {
    const state = get();
    const prev = state.reconciliationPeriods[0];
    const id = `rec-${uid()}`;
    const now = new Date().toISOString();
    const newPeriod: ReconciliationPeriod = {
      id,
      periodLabel: periodLabel.trim() || `Audit ${new Date().toLocaleDateString('en-IN')}`,
      openedAt: now,
      openingCash: prev?.actualCash ?? prev?.openingCash ?? 0,
      openingBank: prev?.actualBank ?? prev?.openingBank ?? 0,
      openingPetrolLitres: prev?.actualPetrolLitres ?? prev?.openingPetrolLitres ?? 0,
      openingDieselLitres: prev?.actualDieselLitres ?? prev?.openingDieselLitres ?? 0,
      status: 'open',
      notes: 'Periodic reconciliation started',
    };
    set((s) => ({
      reconciliationPeriods: [newPeriod, ...s.reconciliationPeriods],
      auditLog: [
        {
          id: `aud-${uid()}`,
          tableName: 'reconciliation_periods',
          recordId: id,
          action: 'INSERT',
          summary: `Started new reconciliation period: ${newPeriod.periodLabel}`,
          performedBy: s.currentUser?.fullName || 'Admin',
          performedAt: now,
        },
        ...s.auditLog,
      ],
    }));
    get().pushToast({ title: 'New reconciliation period started', description: newPeriod.periodLabel, variant: 'success' });
    return id;
  },

  submitReconciliationActuals: ({ periodId, actualCash, actualBank, actualPetrolLitres, actualDieselLitres, notes, closePeriod }) => {
    const now = new Date().toISOString();
    set((s) => ({
      reconciliationPeriods: s.reconciliationPeriods.map((p) =>
        p.id === periodId
          ? {
              ...p,
              actualCash,
              actualBank,
              actualPetrolLitres,
              actualDieselLitres,
              notes: notes ?? p.notes,
              status: closePeriod ? 'closed' : 'investigating',
              closedAt: closePeriod ? now : undefined,
            }
          : p
      ),
    }));
    get().pushToast({
      title: closePeriod ? 'Reconciliation period closed' : 'Actual balances updated',
      variant: 'success',
    });
  },

  saveCustomSalesReport: async (input) => {
    const id = `rep-${uid()}`;
    const now = new Date().toISOString();
    const by = get().currentUser?.fullName || 'Owner';
    const draft: SavedSalesReport = {
      ...input,
      id,
      syncedToSupabase: false,
      createdBy: by,
      createdAt: now,
    };

    const synced = await syncSalesReportToSupabase(draft);
    const saved: SavedSalesReport = { ...draft, syncedToSupabase: synced };

    set((s) => ({
      savedReports: [saved, ...s.savedReports],
      auditLog: [
        {
          id: `aud-${uid()}`,
          tableName: 'sales_reports',
          recordId: id,
          action: 'INSERT',
          summary: `Saved custom sales report "${saved.reportName}" (${saved.startDate} to ${saved.endDate}) — ₹${saved.totalRevenue.toFixed(2)}`,
          performedBy: by,
          performedAt: now,
        },
        ...s.auditLog,
      ],
    }));

    get().pushToast({
      title: synced ? 'Sales report saved to Supabase' : 'Sales report saved locally',
      description: isSupabaseConfigured && !synced
        ? 'Check Supabase connection or RLS auth session'
        : `${saved.reportName} (${saved.startDate} → ${saved.endDate})`,
      variant: 'success',
    });
    return saved;
  },
}));

// Pure Accounting Selectors (enforcing all 20 critical rules)
export function getLatestPrice(prices: FuelPrice[], fuelCode: FuelCode): number {
  const sorted = prices
    .filter((p) => p.fuelCode === fuelCode)
    .sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom));
  return sorted[0]?.pricePerLitre ?? 0;
}

export function getCustomerBalance(customerId: string, txs: CreditTransaction[]): number {
  return txs
    .filter((t) => t.customerId === customerId)
    .reduce((acc, t) => {
      if (t.txType === 'issue') return acc + t.amount;
      if (t.txType === 'repayment' || t.txType === 'reversal') return acc - t.amount;
      return acc;
    }, 0);
}

export function computeFinancialPosition(state: Pick<
  PumpState,
  | 'shifts'
  | 'otherProductSales'
  | 'creditTransactions'
  | 'deliveries'
  | 'supplierPayments'
  | 'expenses'
  | 'movements'
  | 'reconciliationPeriods'
  | 'nozzleReadings'
  | 'fuelUsage'
>) {
  const period = state.reconciliationPeriods[0];
  const openCash = period?.openingCash ?? 0;
  const openBank = period?.openingBank ?? 0;

  // 1. Shift collections (Cash, UPI, Card, Credit, Chitti)
  const shiftCash = state.shifts.reduce((s, sh) => s + sh.payments.cash, 0);
  const shiftDigital = state.shifts.reduce((s, sh) => s + sh.payments.upi + sh.payments.card, 0);
  const shiftCredit = state.shifts.reduce((s, sh) => s + sh.payments.credit, 0);
  const shiftChittiCash = state.shifts
    .filter((sh) => (sh.payments.chittiSource ?? 'cash') === 'cash')
    .reduce((s, sh) => s + sh.payments.chitti, 0);
  const shiftChittiBank = state.shifts
    .filter((sh) => sh.payments.chittiSource === 'bank')
    .reduce((s, sh) => s + sh.payments.chitti, 0);

  // 2. Credit repayments (Cash increases cash; UPI/Bank/Card increases bank)
  const cashCreditRepaid = state.creditTransactions
    .filter((t) => t.txType === 'repayment' && t.paymentMode === 'cash')
    .reduce((s, t) => s + t.amount, 0);
  const digitalCreditRepaid = state.creditTransactions
    .filter((t) => t.txType === 'repayment' && t.paymentMode !== 'cash')
    .reduce((s, t) => s + t.amount, 0);

  // 3. Expenses by source
  const activeExpenses = state.expenses.filter((e) => !e.isDeleted);
  const cashExpenses = activeExpenses.filter((e) => e.paymentSource === 'cash').reduce((s, e) => s + e.amount, 0);
  const bankExpenses = activeExpenses.filter((e) => e.paymentSource !== 'cash').reduce((s, e) => s + e.amount, 0);

  // 4. Cash & Bank movements (transfers do NOT double-count income)
  const bankDeposits = state.movements
    .filter((m) => m.movementType === 'bank_deposit')
    .reduce((s, m) => s + m.amount, 0);
  const bankToCash = state.movements
    .filter((m) => m.movementType === 'bank_to_cash')
    .reduce((s, m) => s + m.amount, 0);
  const ownerCashCollections = state.movements
    .filter((m) => m.movementType === 'owner_collection' && m.sourceAccount === 'cash')
    .reduce((s, m) => s + m.amount, 0);
  const cashWithdrawals = state.movements
    .filter((m) => (m.movementType === 'employee_advance' || m.movementType === 'withdrawal') && m.sourceAccount === 'cash')
    .reduce((s, m) => s + m.amount, 0);
  const bankWithdrawals = state.movements
    .filter((m) => (m.movementType === 'employee_advance' || m.movementType === 'withdrawal' || m.movementType === 'owner_collection') && m.sourceAccount === 'bank')
    .reduce((s, m) => s + m.amount, 0);

  // 5. Supplier payments
  const deliveryCashPaid = state.deliveries
    .filter((d) => d.paymentMethod === 'cash')
    .reduce((s, d) => s + d.amountPaid, 0);
  const deliveryBankPaid = state.deliveries
    .filter((d) => d.paymentMethod !== 'cash')
    .reduce((s, d) => s + d.amountPaid, 0);
  const extraSupplierCash = state.supplierPayments
    .filter((p) => p.paymentSource === 'cash')
    .reduce((s, p) => s + p.amount, 0);
  const extraSupplierBank = state.supplierPayments
    .filter((p) => p.paymentSource !== 'cash')
    .reduce((s, p) => s + p.amount, 0);

  const expectedCash =
    openCash +
    shiftCash +
    cashCreditRepaid +
    bankToCash -
    shiftChittiCash -
    cashExpenses -
    bankDeposits -
    ownerCashCollections -
    cashWithdrawals -
    deliveryCashPaid -
    extraSupplierCash;

  const expectedBank =
    openBank +
    shiftDigital +
    digitalCreditRepaid +
    bankDeposits -
    shiftChittiBank -
    bankToCash -
    bankExpenses -
    bankWithdrawals -
    deliveryBankPaid -
    extraSupplierBank;

  // Receivables & Payables
  const totalCreditIssued = state.creditTransactions
    .filter((t) => t.txType === 'issue')
    .reduce((s, t) => s + t.amount, 0);
  const totalCreditRepaid = cashCreditRepaid + digitalCreditRepaid;
  const outstandingReceivables = totalCreditIssued - totalCreditRepaid;

  const totalDeliveryInvoiced = state.deliveries.reduce((s, d) => s + d.totalInvoiceValue, 0);
  const totalDeliveryPaid = state.deliveries.reduce((s, d) => s + d.amountPaid, 0) +
    state.supplierPayments.reduce((s, p) => s + p.amount, 0);
  const supplierPayables = Math.max(0, totalDeliveryInvoiced - totalDeliveryPaid);

  // Fuel Stock
  const petrolDelivered = state.deliveries.reduce((s, d) => s + d.petrolLitres, 0);
  const dieselDelivered = state.deliveries.reduce((s, d) => s + d.dieselLitres, 0);

  const petrolSold = state.nozzleReadings
    .filter((r) => r.fuelCode === 'PETROL')
    .reduce((s, r) => s + (r.closingReading - r.openingReading - r.testLitres), 0);
  const dieselSold = state.nozzleReadings
    .filter((r) => r.fuelCode === 'DIESEL')
    .reduce((s, r) => s + (r.closingReading - r.openingReading - r.testLitres), 0);

  const petrolUsage = state.fuelUsage
    .filter((u) => u.fuelCode === 'PETROL' && u.usageType !== 'test')
    .reduce((s, u) => s + u.litres, 0);
  const dieselUsage = state.fuelUsage
    .filter((u) => u.fuelCode === 'DIESEL' && u.usageType !== 'test')
    .reduce((s, u) => s + u.litres, 0);

  const expectedPetrolStock = (period?.openingPetrolLitres ?? 0) + petrolDelivered - petrolSold - petrolUsage;
  const expectedDieselStock = (period?.openingDieselLitres ?? 0) + dieselDelivered - dieselSold - dieselUsage;

  return {
    expectedCash,
    expectedBank,
    outstandingReceivables,
    supplierPayables,
    expectedPetrolStock,
    expectedDieselStock,
    shiftCash,
    shiftDigital,
    shiftCredit,
    shiftChitti: shiftChittiCash + shiftChittiBank,
    ownerCashCollections,
    totalExpenses: cashExpenses + bankExpenses,
  };
}
