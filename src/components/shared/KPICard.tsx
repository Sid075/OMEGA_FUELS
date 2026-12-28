import { useState, type ReactNode } from 'react';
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
    <div
      className={cn(
        'group card-surface card-surface-interactive relative rounded-xl p-5',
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
              title={copied ? 'Copied' : 'Copy value'}
              aria-label={copied ? 'Copied value' : 'Copy value'}
              className="rounded-md p-1 opacity-100 transition-opacity hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] sm:opacity-0 sm:group-hover:opacity-100"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          )}
          {icon}
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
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
    </div>
  );
}
