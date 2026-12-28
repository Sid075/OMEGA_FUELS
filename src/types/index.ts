export type UserRole = 'admin' | 'manager';

export type FuelCode = 'PETROL' | 'DIESEL';

export type PaymentMethod = 'cash' | 'upi' | 'card' | 'credit' | 'chitti';

export type ShiftType = 'Morning' | 'Evening' | 'Night';
export type ShiftStatus = 'open' | 'closed' | 'reconciled';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarInitials: string;
}

export interface Employee {
  id: string;
  name: string;
  phone: string;
  designation: string;
  isActive: boolean;
}

export interface FuelPrice {
  id: string;
  fuelCode: FuelCode;
  pricePerLitre: number;
  effectiveFrom: string; // ISO
  createdBy: string;
}

export interface Nozzle {
  id: string;
  code: string;
  fuelCode: FuelCode;
  currentMeter: number;
  isActive: boolean;
}

export interface NozzleReading {
  id: string;
  shiftId: string;
  nozzleCode: string;
  fuelCode: FuelCode;
  openingReading: number;
  closingReading: number;
  testLitres: number;
  appliedPrice: number; // Immutable historical snapshot
  recordedBy: string;
  createdAt: string;
}

export interface OtherProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  unitPrice: number;
  stockQty: number;
}

export interface OtherProductSale {
  id: string;
  shiftId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  paymentMethod: 'cash' | 'upi' | 'card' | 'credit';
  recordedBy: string;
  createdAt: string;
}

export interface ShiftPaymentBreakdown {
  cash: number;
  upi: number;
  card: number;
  credit: number;
  chitti: number;
  chittiSource?: 'cash' | 'bank';
}

export interface Shift {
  id: string;
  shiftCode: string;
  shiftDate: string; // YYYY-MM-DD
  shiftType: ShiftType;
  status: ShiftStatus;
  startedAt: string;
  endedAt?: string;
  assignedEmployeeIds: string[];
  payments: ShiftPaymentBreakdown;
  notes?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  vehicleNumbers: string;
  creditLimit: number;
  isActive: boolean;
}

export interface CreditTransaction {
  id: string;
  customerId: string;
  shiftId?: string;
  txType: 'issue' | 'repayment' | 'reversal';
  paymentMode?: 'cash' | 'upi' | 'bank' | 'card';
  amount: number;
  description: string;
  txDate: string;
  recordedBy: string;
}

export interface ChittiEntry {
  id: string;
  shiftId?: string;
  referenceNo: string;
  partyName: string;
  amount: number;
  status: 'open' | 'settled' | 'reversed';
  settledMode?: 'cash' | 'upi' | 'bank';
  settledAt?: string;
  notes: string;
  createdAt: string;
  recordedBy: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactInfo: string;
}

export interface FuelDelivery {
  id: string;
  supplierId: string;
  supplierName: string;
  invoiceNo: string;
  deliveryDatetime: string;
  petrolLitres: number;
  petrolRate: number;
  dieselLitres: number;
  dieselRate: number;
  totalInvoiceValue: number;
  amountPaid: number;
  paymentMethod: 'bank' | 'cash' | 'upi' | 'credit' | 'mixed';
  recordedBy: string;
}

export interface SupplierPayment {
  id: string;
  supplierId: string;
  deliveryId?: string;
  amount: number;
  paymentSource: 'bank' | 'cash' | 'upi';
  paymentDate: string;
  referenceNo: string;
  recordedBy: string;
}

export interface FuelUsageEntry {
  id: string;
  shiftId?: string;
  fuelCode: FuelCode;
  usageType: 'test' | 'generator' | 'other';
  litres: number;
  notes: string;
  createdAt: string;
  recordedBy: string;
}

export interface TankMeasurement {
  id: string;
  measuredAt: string;
  petrolMeasuredLitres: number | null;
  dieselMeasuredLitres: number | null;
  notes: string;
  recordedBy: string;
}

export interface Expense {
  id: string;
  shiftId?: string;
  expenseDate: string;
  category: string;
  amount: number;
  paymentSource: 'cash' | 'bank' | 'upi';
  description: string;
  recordedBy: string;
  isDeleted?: boolean;
}

export type CashBankMovementType =
  | 'owner_collection'
  | 'employee_advance'
  | 'withdrawal'
  | 'bank_deposit'
  | 'bank_to_cash';

export interface CashBankMovement {
  id: string;
  shiftId?: string;
  movementType: CashBankMovementType;
  sourceAccount: 'cash' | 'bank';
  amount: number;
  recipient: string;
  purpose: string;
  referenceNo: string;
  approvalStatus: 'pending' | 'approved' | 'flagged';
  movementAt: string;
  recordedBy: string;
}

export interface ReconciliationPeriod {
  id: string;
  periodLabel: string;
  openedAt: string;
  closedAt?: string;
  openingCash: number;
  openingBank: number;
  openingPetrolLitres: number;
  openingDieselLitres: number;
  actualCash?: number;
  actualBank?: number;
  actualPetrolLitres?: number;
  actualDieselLitres?: number;
  status: 'open' | 'closed' | 'investigating';
  notes?: string;
}

export interface AuditLogEntry {
  id: string;
  tableName: string;
  recordId: string;
  action: 'INSERT' | 'UPDATE' | 'SOFT_DELETE' | 'REVERSAL';
  summary: string;
  performedBy: string;
  performedAt: string;
}

export interface SavedSalesReport {
  id: string;
  reportName: string;
  startDate: string;
  endDate: string;
  fuelFilter: 'all' | 'PETROL' | 'DIESEL' | 'OTHER';
  paymentFilter: 'all' | 'cash' | 'upi' | 'card' | 'credit';
  shiftSlotFilter: 'all' | 'Morning' | 'Evening' | 'Night';
  totalPetrolLitres: number;
  totalDieselLitres: number;
  totalFuelSales: number;
  totalProductSales: number;
  totalRevenue: number;
  shiftsIncluded: number;
  syncedToSupabase: boolean;
  createdBy: string;
  createdAt: string;
}
