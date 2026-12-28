import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Flame, Lock, Mail, Moon, ShieldCheck, Sun, UserCog } from 'lucide-react';
import { usePumpStore } from '@/stores/pumpStore';
import { useThemeStore } from '@/stores/themeStore';
import type { UserRole } from '@/types';

export function LoginPage() {
  const { loginAs } = usePumpStore();
  const { theme, toggleTheme } = useThemeStore();
  const [email, setEmail] = useState('arjun@omegafuels.in');
  const [password, setPassword] = useState('••••••••••••');
  const [selectedRole, setSelectedRole] = useState<UserRole>('admin');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginAs(selectedRole, email);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
      <button
        type="button"
        onClick={toggleTheme}
        className="absolute right-6 top-6 flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
      >
        {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-indigo-500" />}
        {theme === 'dark' ? 'Light' : 'Dark'}
      </button>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 shadow-xl dark:shadow-black/50"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">OMEGA FUELS</h1>
            <p className="text-xs text-[var(--text-muted)]">Petrol Pump Operations & Financial Control</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Access Role (Demo / Supabase Auth)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedRole('admin');
                  setEmail('arjun@omegafuels.in');
                }}
                className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium transition-all ${
                  selectedRole === 'admin'
                    ? 'border-orange-500 bg-orange-500/10 text-orange-500'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Owner / Admin
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedRole('manager');
                  setEmail('rajesh@omegafuels.in');
                }}
                className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium transition-all ${
                  selectedRole === 'manager'
                    ? 'border-orange-500 bg-orange-500/10 text-orange-500'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <UserCog className="h-4 w-4" />
                Station Manager
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.98 }}
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 py-2.5 text-sm font-medium text-white shadow-md shadow-orange-500/20 transition-opacity hover:opacity-95"
          >
            Sign in to Station
            <ArrowRight className="h-4 w-4" />
          </motion.button>
        </form>

        <p className="mt-5 text-center text-[11px] text-[var(--text-muted)]">
          Database-enforced RLS & audit logging ready for Supabase PostgreSQL.
        </p>
      </motion.div>
    </div>
  );
}
