import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Droplets,
  Fuel,
  Landmark,
  LayoutDashboard,
  LogOut,
  Package,
  Scale,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSidebarStore } from '@/stores/themeStore';
import { usePumpStore } from '@/stores/pumpStore';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  badgeColor?: 'orange' | 'red' | 'amber';
}

export function Sidebar() {
  const location = useLocation();
  const { collapsed, mobileOpen, toggleCollapsed, setMobileOpen } = useSidebarStore();
  const { currentUser, shifts, movements, loginAs, logout } = usePumpStore();
  const [reportsOpen, setReportsOpen] = useState(location.pathname.startsWith('/reports'));

  const openShiftsCount = shifts.filter((s) => s.status === 'open').length;
  const pendingAlertsCount = movements.filter((m) => m.approvalStatus === 'pending').length;

  const operationsNav: NavItem[] = [
    { label: 'Dashboard', to: '/', icon: LayoutDashboard },
    { label: 'Shift Entry', to: '/shifts', icon: Clock, badge: openShiftsCount || undefined, badgeColor: 'orange' },
    { label: 'Fuel Sales & Prices', to: '/fuel-sales', icon: Fuel },
  ];

  const ledgersNav: NavItem[] = [
    { label: 'Credit Book', to: '/credit-book', icon: CreditCard },
    { label: 'Fuel Stock & Loads', to: '/fuel-stock', icon: Droplets },
    { label: 'Cash & Bank', to: '/cash-bank', icon: Landmark, badge: pendingAlertsCount || undefined, badgeColor: 'red' },
    { label: 'Other Products', to: '/other-products', icon: Package },
  ];

  const reportSubNav = [
    { label: 'Revenue & Sales', to: '/reports' },
    { label: 'Credit & Receivables', to: '/reports/credit' },
    { label: 'Stock & Deliveries', to: '/reports/stock' },
    { label: 'Audit & Withdrawals', to: '/reports/audit' },
  ];

  const renderBadge = (count?: number, color: 'orange' | 'red' | 'amber' = 'orange') => {
    if (!count) return null;
    const colorMap = {
      orange: 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
      red: 'bg-rose-500 text-white',
      amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    };
    return (
      <span className={cn('ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums', colorMap[color])}>
        {count}
      </span>
    );
  };

  const sidebarContent = (isMobile = false) => {
    const isCompact = collapsed && !isMobile;
    return (
      <div className="flex h-full flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] select-none">
        {/* Brand Header */}
        <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-3.5">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <img
              src="/logo.png"
              alt="OMEGA FUELS"
              className="h-8 w-8 shrink-0 rounded-full object-cover shadow-sm"
            />
            {!isCompact && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="min-w-0 leading-tight"
              >
                <p className="truncate text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                  OMEGA FUELS
                </p>
                <p className="text-[10px] font-medium text-[var(--text-muted)]">v1.0 • Station ERP</p>
              </motion.div>
            )}
          </div>

          {isMobile ? (
            <button
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={toggleCollapsed}
              title={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              className="rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              {isCompact ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          )}
        </div>

        {/* Navigation Links (grouped for low cognitive load) */}
        <nav className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3">
          {[
            { title: 'Operations', items: operationsNav },
            { title: 'Ledgers & Stock', items: ledgersNav },
          ].map((group) => (
            <div key={group.title} className="space-y-0.5">
              {!isCompact && (
                <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {group.title}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => isMobile && setMobileOpen(false)}
                    title={isCompact ? item.label : undefined}
                    className={cn(
                      'group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
                      active
                        ? 'text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                    )}
                  >
                    {active && (
                      <motion.div
                        layoutId="sidebar-active-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                        className="absolute inset-0 rounded-lg bg-[var(--bg-subtle)] ring-1 ring-[var(--border-subtle)]"
                      />
                    )}
                    <Icon
                      className={cn(
                        'relative z-10 h-4 w-4 shrink-0 transition-colors',
                        active ? 'text-orange-500' : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                      )}
                    />
                    {!isCompact && (
                      <>
                        <span className="relative z-10 truncate">{item.label}</span>
                        <span className="relative z-10 ml-auto">{renderBadge(item.badge, item.badgeColor)}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}

          {/* Audit & Control Group */}
          <div className="space-y-0.5">
            {!isCompact && (
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Audit & Control
              </p>
            )}
            <NavLink
              to="/reconciliation"
              onClick={() => isMobile && setMobileOpen(false)}
              title={isCompact ? 'Reconciliation' : undefined}
              className={cn(
                'group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
                location.pathname.startsWith('/reconciliation')
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
              )}
            >
              {location.pathname.startsWith('/reconciliation') && (
                <motion.div
                  layoutId="sidebar-active-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                  className="absolute inset-0 rounded-lg bg-[var(--bg-subtle)] ring-1 ring-[var(--border-subtle)]"
                />
              )}
              <Scale
                className={cn(
                  'relative z-10 h-4 w-4 shrink-0 transition-colors',
                  location.pathname.startsWith('/reconciliation')
                    ? 'text-orange-500'
                    : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                )}
              />
              {!isCompact && <span className="relative z-10 truncate">Reconciliation</span>}
            </NavLink>

            {/* Expandable Reports Menu */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => (isCompact ? null : setReportsOpen((o) => !o))}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
                location.pathname.startsWith('/reports')
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
              )}
            >
              <BarChart3
                className={cn(
                  'h-4 w-4 shrink-0',
                  location.pathname.startsWith('/reports') ? 'text-orange-500' : 'text-[var(--text-muted)]'
                )}
              />
              {!isCompact && (
                <>
                  <span className="truncate">Reports</span>
                  <ChevronDown
                    className={cn('ml-auto h-3.5 w-3.5 text-[var(--text-muted)] transition-transform', reportsOpen && 'rotate-180')}
                  />
                </>
              )}
            </button>

            <AnimatePresence initial={false}>
              {!isCompact && reportsOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden pl-6 pr-1"
                >
                  <div className="my-1 space-y-0.5 border-l border-[var(--border-subtle)] pl-3">
                    {reportSubNav.map((sub) => {
                      const active = location.pathname === sub.to;
                      return (
                        <NavLink
                          key={sub.to}
                          to={sub.to}
                          onClick={() => isMobile && setMobileOpen(false)}
                          className={cn(
                            'block rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                            active
                              ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          )}
                        >
                          {sub.label}
                        </NavLink>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <NavLink
            to="/settings"
            onClick={() => isMobile && setMobileOpen(false)}
            title={isCompact ? 'Settings & Backups' : undefined}
            className={cn(
              'group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
              location.pathname.startsWith('/settings')
                ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)] ring-1 ring-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
            )}
          >
            <Settings
              className={cn(
                'h-4 w-4 shrink-0',
                location.pathname.startsWith('/settings') ? 'text-orange-500' : 'text-[var(--text-muted)]'
              )}
            />
            {!isCompact && <span className="truncate">Settings & Backups</span>}
          </NavLink>
          </div>
        </nav>

        {/* Role & User Footer */}
        <div className="border-t border-[var(--border-subtle)] p-2.5">
          {!isCompact && currentUser && (
            <div className="mb-2 flex items-center justify-between rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px]">
              <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                <ShieldCheck className="h-3.5 w-3.5 text-orange-500" />
                Role: <strong className="uppercase text-[var(--text-primary)]">{currentUser.role}</strong>
              </span>
              <button
                type="button"
                onClick={() => loginAs(currentUser.role === 'admin' ? 'manager' : 'admin')}
                className="font-medium text-orange-500 hover:underline"
              >
                Switch
              </button>
            </div>
          )}

          <div className="flex items-center gap-2.5 rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-orange-500 to-amber-400 text-xs font-bold text-white">
              {currentUser?.avatarInitials ?? 'OF'}
            </div>
            {!isCompact && (
              <>
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                    {currentUser?.fullName}
                  </p>
                  <p className="truncate text-[11px] text-[var(--text-muted)]">{currentUser?.email}</p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-rose-500"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 68 : 248 }}
        transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
        className="hidden h-dvh shrink-0 lg:block"
      >
        {sidebarContent(false)}
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
              className="fixed inset-y-0 left-0 z-50 h-dvh w-64 lg:hidden"
            >
              {sidebarContent(true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
