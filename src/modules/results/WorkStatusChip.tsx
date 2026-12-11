import { StatusChip, type Tone } from '@/components/common/StatusChip';
import type { WorkItem, WorkStatus } from '@/types';

export const WORK_TONE: Record<WorkStatus, Tone> = {
  overdue: 'error',
  due: 'warning',
  submitted: 'info',
  awaiting_release: 'warning',
  graded: 'success',
  published: 'success',
  upcoming: 'neutral',
};

export function WorkStatusChip({ work }: { work: WorkItem }) {
  return <StatusChip tone={WORK_TONE[work.status]}>{work.statusLabel}</StatusChip>;
}

export const isReleased = (w: WorkItem) => w.status === 'published' || w.status === 'graded';
