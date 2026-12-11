import type { ReactNode } from 'react';
import type { ApiState } from '@/hooks/useApi';
import { NoAccessPage } from '@/routes/SystemPages';
import { ErrorState, PageSkeleton } from './States';

/** Loading skeleton, 403 -> No access, other errors -> ErrorState with Retry. */
export function QueryView<T>({
  q,
  children,
  skeleton,
}: {
  q: ApiState<T>;
  children: (data: T) => ReactNode;
  skeleton?: ReactNode;
}) {
  if (q.error?.status === 403) return <NoAccessPage inShell />;
  if (q.error) return <ErrorState error={q.error} onRetry={q.retry} />;
  if (q.data === undefined) return <>{skeleton ?? <PageSkeleton />}</>;
  return <>{children(q.data)}</>;
}
