import { useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AnimatedNumber } from './AnimatedNumber';

interface KPICardProps {
  title: string;
  value: number;
  formatter: (v: number) => string;
  subtitle?: string;
  trend?: { label: string; positive: boolean };
  icon?: ReactNode;
  delay?: number;
  copyable?: boolean;
  className?: string;
}

export function KPICard({
  title,
  value,
  formatter,
  subtitle,
  trend,
  icon,
  delay = 0,
  copyable = false,
  className,
}: KPICardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(formatter(value));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -2 }}
      className={cn(
        'group relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition-shadow hover:shadow-md dark:hover:shadow-black/30',
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">{title}</span>
        <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
          {copyable && (
            <button
              type="button"
              onClick={handleCopy}
              title="Copy value"
              className="rounded-md p-1 opacity-0 transition-opacity hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] group-hover:opacity-100"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          )}
          {icon}
        </div>
      </div>

      <div className="mt-2.5 flex items-baseline gap-2.5">
        <AnimatedNumber
          value={value}
          formatter={formatter}
          className="tabular-nums text-2xl font-semibold tracking-tight text-[var(--text-primary)]"
        />
        {trend && (
          <span
            className={cn(
              'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums',
              trend.positive
                ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
            )}
          >
            {trend.label}
          </span>
        )}
      </div>

      {subtitle && <p className="mt-1.5 text-xs text-[var(--text-muted)]">{subtitle}</p>}
    </motion.div>
  );
}
