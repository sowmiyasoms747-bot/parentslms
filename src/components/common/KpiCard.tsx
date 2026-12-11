import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';

export function KpiCard({
  label,
  value,
  sub,
  icon,
  to,
  subTone = 'muted',
  className,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: ReactNode;
  to?: string;
  subTone?: 'muted' | 'success' | 'warning' | 'error';
  className?: string;
}) {
  const subCls = {
    muted: 'text-muted',
    success: 'text-success',
    warning: 'text-warning',
    error: 'text-error',
  }[subTone];
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12.5px] font-semibold text-muted">{label}</span>
        {icon && <span className="text-muted [&_svg]:h-4 [&_svg]:w-4">{icon}</span>}
      </div>
      <div className="mt-2 font-heading text-[24px] font-bold leading-none text-ink sm:text-[26px]">
        {value}
      </div>
      {sub && <div className={cn('mt-2 text-[12.5px]', subCls)}>{sub}</div>}
      {to && (
        <ChevronRight
          aria-hidden
          className="absolute bottom-3 right-3 h-4 w-4 text-muted/50 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
        />
      )}
    </>
  );
  const cls = cn(
    'group relative block rounded-card border border-line bg-surface p-4 shadow-card sm:p-5',
    className,
  );
  return to ? (
    <Link
      to={to}
      className={cn(
        cls,
        'transition-colors duration-150 hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
      )}
    >
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
