import { Construction } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

/** For features that are not active in this build. */
export function PlaceholderPanel({
  title,
  children,
  className,
}: {
  title: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('rounded-card border border-dashed border-[#C5CEDD] bg-bg/60 p-5', className)}>
      <p className="flex items-center gap-2 font-semibold text-ink">
        <Construction aria-hidden className="h-4 w-4 text-warning" />
        {title}
      </p>
      {children && <div className="mt-2 text-sm text-muted">{children}</div>}
    </div>
  );
}
