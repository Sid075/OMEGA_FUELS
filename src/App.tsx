import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { applyThemeClass, useThemeStore } from '@/stores/themeStore';
import { usePumpStore } from '@/stores/pumpStore';
import { MainLayout } from '@/components/layout/MainLayout';
import { LoginPage } from '@/features/auth/LoginPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ShiftsPage } from '@/features/shifts/ShiftsPage';
import { FuelSalesPage } from '@/features/fuel-sales/FuelSalesPage';
import { OtherProductsPage } from '@/features/other-products/OtherProductsPage';
import { CreditBookPage } from '@/features/credit-book/CreditBookPage';
import { FuelStockPage } from '@/features/fuel-stock/FuelStockPage';
import { CashBankPage } from '@/features/cash-bank/CashBankPage';
import { ReconciliationPage } from '@/features/reconciliation/ReconciliationPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';

const queryClient = new QueryClient();

export function App() {
  const theme = useThemeStore((s) => s.theme);
  const currentUser = usePumpStore((s) => s.currentUser);

  useEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  if (!currentUser) {
    return <LoginPage />;
  }

  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/shifts" element={<ShiftsPage />} />
              <Route path="/fuel-sales" element={<FuelSalesPage />} />
              <Route path="/other-products" element={<OtherProductsPage />} />
              <Route path="/credit-book" element={<CreditBookPage />} />
              <Route path="/fuel-stock" element={<FuelStockPage />} />
              <Route path="/cash-bank" element={<CashBankPage />} />
              <Route path="/reconciliation" element={<ReconciliationPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/reports/credit" element={<CreditBookPage />} />
              <Route path="/reports/stock" element={<FuelStockPage />} />
              <Route path="/reports/audit" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;
