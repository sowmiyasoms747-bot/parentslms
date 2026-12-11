import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export type Tone = 'success' | 'warning' | 'error' | 'info' | 'neutral' | 'account';

const tones: Record<Tone, string> = {
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  error: 'bg-error-bg text-error',
  info: 'bg-info-bg text-info',
  neutral: 'bg-neutral-bg text-neutral',
  account: 'bg-account-bg text-account',
};

/** Colour is always paired with a word. */
export function StatusChip({
  tone,
  children,
  icon,
  className,
  dot = true,
}: {
  tone: Tone;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[3px] text-[12px] font-semibold leading-4',
        tones[tone],
        className,
      )}
    >
      {icon ?? (dot && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />)}
      {children}
    </span>
  );
}
