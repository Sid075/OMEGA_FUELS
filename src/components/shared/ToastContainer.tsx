import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { usePumpStore } from '@/stores/pumpStore';
import { cn } from '@/lib/utils';

const icons = {
  success: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
  error: <XCircle className="h-4 w-4 text-rose-500" />,
  warning: <AlertTriangle className="h-4 w-4 text-amber-500" />,
  info: <Info className="h-4 w-4 text-sky-500" />,
};

export function ToastContainer() {
  const toasts = usePumpStore((s) => s.toasts);
  const dismissToast = usePumpStore((s) => s.dismissToast);

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const v = t.variant ?? 'info';
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
              className={cn(
                'pointer-events-auto relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 shadow-lg dark:shadow-black/50'
              )}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0">{icons[v]}</div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[var(--text-primary)]">{t.title}</p>
                  {t.description && (
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{t.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  aria-label="Dismiss notification"
                  className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: 4.2, ease: 'linear' }}
                className="absolute bottom-0 left-0 h-0.5 w-full origin-left bg-orange-500/75"
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
