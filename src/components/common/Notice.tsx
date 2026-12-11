import { AlertTriangle, Eye, Info, Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { t } from '@/i18n/en';
import { cn } from '@/utils/cn';

export function Notice({
  tone = 'info',
  children,
  icon,
  className,
  title,
}: {
  tone?: 'info' | 'warning' | 'neutral' | 'success' | 'error';
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
  title?: string;
}) {
  const cls = {
    info: 'bg-info-bg text-[#16346F] border-info/15',
    warning: 'bg-warning-bg text-warning border-warning/20',
    neutral: 'bg-neutral-bg text-neutral border-neutral/15',
    success: 'bg-success-bg text-success border-success/20',
    error: 'bg-error-bg text-error border-error/20',
  }[tone];
  return (
    <div
      className={cn('flex gap-2.5 rounded-control border px-3.5 py-3 text-[13px] leading-5', cls, className)}
    >
      <span className="mt-0.5 shrink-0 [&_svg]:h-4 [&_svg]:w-4">
        {icon ?? (tone === 'warning' ? <AlertTriangle /> : <Info />)}
      </span>
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function ReadOnlyNotice({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <Notice tone="info" icon={<Eye />} className={className}>
      {children ?? t.notices.readOnly}
    </Notice>
  );
}

export function LockedValue({
  label = 'Hidden',
  title = 'Hidden until published',
}: {
  label?: string;
  title?: string;
}) {
  return (
    <span title={title} className="inline-flex items-center gap-1 text-[13px] font-medium text-muted">
      <Lock aria-hidden className="h-3.5 w-3.5" />
      {label}
      <span className="sr-only"> ({title})</span>
    </span>
  );
}
