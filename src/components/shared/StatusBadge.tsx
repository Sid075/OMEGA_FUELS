import { cn } from '@/lib/utils';

type BadgeVariant =
  | 'open'
  | 'closed'
  | 'reconciled'
  | 'paid'
  | 'settled'
  | 'approved'
  | 'pending'
  | 'overdue'
  | 'flagged'
  | 'investigating'
  | 'info';

const styles: Record<BadgeVariant, string> = {
  open: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25',
  info: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25',
  closed: 'bg-zinc-500/12 text-zinc-600 dark:text-zinc-300 border-zinc-500/25',
  reconciled: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  paid: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  settled: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  approved: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  pending: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25',
  investigating: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25',
  overdue: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25',
  flagged: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25',
};

const pulseVariants = new Set<BadgeVariant>(['open', 'overdue', 'flagged']);

export function StatusBadge({
  variant,
  label,
  className,
}: {
  variant: BadgeVariant;
  label?: string;
  className?: string;
}) {
  const showDot = pulseVariants.has(variant);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize tracking-wide',
        styles[variant],
        className
      )}
    >
      {showDot && (
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-75" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
        </span>
      )}
      {label ?? variant}
    </span>
  );
}
