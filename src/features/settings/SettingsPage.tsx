import { useState } from 'react';
import { Database, Download, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import { usePumpStore } from '@/stores/pumpStore';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function SettingsPage() {
  const state = usePumpStore();
  const [empName, setEmpName] = useState('');
  const [empPhone, setEmpPhone] = useState('');
  const [empRole, setEmpRole] = useState('Nozzle Attendant');

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName) return;
    state.addEmployee({ name: empName, phone: empPhone, designation: empRole, isActive: true });
    setEmpName('');
    setEmpPhone('');
  };

  const handleExportFullBackup = () => {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      app: 'OMEGA FUELS v1.0',
      data: {
        employees: state.employees,
        fuelPrices: state.fuelPrices,
        nozzles: state.nozzles,
        shifts: state.shifts,
        nozzleReadings: state.nozzleReadings,
        otherProducts: state.otherProducts,
        otherProductSales: state.otherProductSales,
        customers: state.customers,
        creditTransactions: state.creditTransactions,
        chittiEntries: state.chittiEntries,
        deliveries: state.deliveries,
        supplierPayments: state.supplierPayments,
        fuelUsage: state.fuelUsage,
        tankMeasurements: state.tankMeasurements,
        expenses: state.expenses,
        movements: state.movements,
        reconciliationPeriods: state.reconciliationPeriods,
        auditLog: state.auditLog,
      },
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `omega-fuels-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    state.pushToast({ title: 'Full JSON backup downloaded', variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          Settings, Employees & Backups
        </h1>
        <p className="text-xs text-[var(--text-muted)]">
          Staff roster, database security status, and independent backup exports
        </p>
      </div>

      {/* Employee Management */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-orange-500" />
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Employee Roster</h2>
        </div>

        <form onSubmit={handleAddEmployee} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            required
            placeholder="Full Name"
            value={empName}
            onChange={(e) => setEmpName(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
          />
          <input
            placeholder="Phone"
            value={empPhone}
            onChange={(e) => setEmpPhone(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
          />
          <input
            placeholder="Designation"
            value={empRole}
            onChange={(e) => setEmpRole(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="flex items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-xs font-medium text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Add Staff
          </button>
        </form>

        <div className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)]">
          {state.employees.map((e) => (
            <div key={e.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
              <div>
                <p className="font-medium text-[var(--text-primary)]">{e.name}</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {e.designation} • {e.phone}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => state.toggleEmployeeActive(e.id)}>
                  <StatusBadge variant={e.isActive ? 'approved' : 'closed'} label={e.isActive ? 'Active' : 'Inactive'} />
                </button>
                <button
                  type="button"
                  onClick={() => state.removeEmployee(e.id)}
                  title={`Remove ${e.name}`}
                  className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors hover:bg-rose-500/12 hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Backup & Recovery Card */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-sky-500" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Independent Backup Export</h2>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Download a complete JSON snapshot of all shifts, readings, credit ledgers, deliveries, and audit logs for
            offline encrypted storage.
          </p>
          <button
            type="button"
            onClick={handleExportFullBackup}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white hover:bg-sky-500"
          >
            <Download className="h-3.5 w-3.5" /> Download Full Station Backup (.json)
          </button>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Database Security & RLS</h2>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            PostgreSQL migrations, Row Level Security policies, and atomic audit triggers are included in{' '}
            <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11px]">
              supabase/migrations/
            </code>
            .
          </p>
          <StatusBadge variant="approved" label="RLS + Audit Triggers Ready" />
        </div>
      </div>
    </div>
  );
}
