import { useLocation, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bell, Menu, Moon, Sun } from 'lucide-react';
import { useSidebarStore, useThemeStore } from '@/stores/themeStore';
import { usePumpStore } from '@/stores/pumpStore';
import { StatusBadge } from '@/components/shared/StatusBadge';

const routeTitles: Record<string, string[]> = {
  '/': ['Dashboard'],
  '/shifts': ['Operations', 'Centralized Shift Entry'],
  '/fuel-sales': ['Operations', 'Fuel Sales & Prices'],
  '/other-products': ['Operations', 'Other Products'],
  '/credit-book': ['Receivables', 'Credit Book'],
  '/fuel-stock': ['Inventory', 'Fuel Stock & Deliveries'],
  '/cash-bank': ['Financial', 'Cash & Bank Movements'],
  '/reconciliation': ['Audit', 'Load-to-Load Reconciliation'],
  '/reports': ['Reports', 'Revenue & Sales'],
  '/reports/credit': ['Reports', 'Credit & Receivables'],
  '/reports/stock': ['Reports', 'Stock & Deliveries'],
  '/reports/audit': ['Reports', 'Audit & Withdrawals'],
  '/settings': ['System', 'Settings & Backups'],
};

export function TopBar() {
  const location = useLocation();
  const { theme, toggleTheme } = useThemeStore();
  const { setMobileOpen } = useSidebarStore();
  const { shifts, movements } = usePumpStore();

  const crumbs = routeTitles[location.pathname] ?? ['OMEGA FUELS'];
  const activeShift = shifts.find((s) => s.status === 'open');
  const pendingCount = movements.filter((m) => m.approvalStatus === 'pending').length;

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-4 backdrop-blur-md lg:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
          {crumbs.map((c, idx) => (
            <span key={c} className="flex items-center gap-2">
              {idx > 0 && <span>›</span>}
              <span className={idx === crumbs.length - 1 ? 'text-[var(--text-primary)]' : ''}>{c}</span>
            </span>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-2.5">
        {activeShift && (
          <Link
            to="/shifts"
            className="hidden items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1 text-xs transition-colors hover:border-orange-500/40 sm:flex"
          >
            <StatusBadge variant="open" label="Live Shift" className="border-0 bg-transparent px-0 py-0" />
            <span className="font-mono text-[11px] text-[var(--text-secondary)]">{activeShift.shiftCode}</span>
          </Link>
        )}

        <Link
          to="/cash-bank"
          title="Pending approvals & alerts"
          className="relative rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
        >
          <Bell className="h-4 w-4" />
          {pendingCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
              {pendingCount}
            </span>
          )}
        </Link>

        {/* Animated Light/Dark Mode Toggle */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={toggleTheme}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
        >
          <motion.span
            key={theme}
            initial={{ rotate: -45, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            transition={{ duration: 0.2 }}
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-indigo-500" />}
          </motion.span>
          <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </motion.button>
      </div>
    </header>
  );
}
