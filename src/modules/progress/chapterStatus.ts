import type { Tone } from '@/components/common/StatusChip';
import type { ChapterStatus } from '@/types';

export const CHAPTER_TONE: Record<ChapterStatus, Tone> = {
  completed: 'success',
  in_progress: 'info',
  quiz_pending: 'warning',
  not_started: 'neutral',
};
