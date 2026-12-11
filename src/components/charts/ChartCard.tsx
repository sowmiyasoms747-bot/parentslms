import type { ReactNode } from 'react';
import { Card, CardHeader } from '@/components/ui/card';

export function ChartCard({
  title,
  subtitle,
  action,
  summary,
  children,
  className,
}: {
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
  /** Plain-text summary for screen readers and for anyone who prefers text. */
  summary: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader title={title} subtitle={subtitle} action={action} />
      <figure className="px-5 pb-5 pt-3">
        {children}
        <figcaption className="mt-2 text-[12.5px] text-muted">{summary}</figcaption>
      </figure>
    </Card>
  );
}
