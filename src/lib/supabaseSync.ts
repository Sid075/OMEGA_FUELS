import { isSupabaseConfigured, supabase } from './supabase';
import type { NozzleReading, OtherProductSale, SavedSalesReport, Shift } from '@/types';

/**
 * Persists sales & shift records to Supabase when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured.
 * Silently no-ops in local/offline mode without breaking UI state.
 */
export async function syncShiftToSupabase(shift: Shift): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { error } = await supabase.from('shifts').upsert({
      shift_code: shift.shiftCode,
      shift_date: shift.shiftDate,
      shift_type: shift.shiftType,
      status: shift.status,
      started_at: shift.startedAt,
      ended_at: shift.endedAt ?? null,
      notes: shift.notes ?? null,
      chitti_amount: shift.payments.chitti,
      chitti_source: shift.payments.chittiSource ?? 'cash',
    }, { onConflict: 'shift_code' });
    return !error;
  } catch {
    return false;
  }
}

export async function syncNozzleReadingToSupabase(reading: NozzleReading): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { error } = await supabase.from('nozzle_readings').insert({
      opening_reading: reading.openingReading,
      closing_reading: reading.closingReading,
      test_litres: reading.testLitres,
      applied_price: reading.appliedPrice,
    });
    return !error;
  } catch {
    return false;
  }
}

export async function syncProductSaleToSupabase(sale: OtherProductSale): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { error } = await supabase.from('other_product_sales').insert({
      quantity: sale.quantity,
      unit_price: sale.unitPrice,
      payment_method: sale.paymentMethod,
    });
    return !error;
  } catch {
    return false;
  }
}

export async function syncSalesReportToSupabase(report: SavedSalesReport): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { error } = await supabase.from('sales_reports').insert({
      report_name: report.reportName,
      start_date: report.startDate,
      end_date: report.endDate,
      fuel_filter: report.fuelFilter,
      payment_filter: report.paymentFilter,
      shift_slot_filter: report.shiftSlotFilter,
      total_petrol_litres: report.totalPetrolLitres,
      total_diesel_litres: report.totalDieselLitres,
      total_fuel_sales: report.totalFuelSales,
      total_product_sales: report.totalProductSales,
      total_revenue: report.totalRevenue,
      report_payload: report,
    });
    return !error;
  } catch {
    return false;
  }
}
