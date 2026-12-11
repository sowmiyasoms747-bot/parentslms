import { Check } from 'lucide-react';
import type { StepState } from '@/types';
import { cn } from '@/utils/cn';

const STEPS = [
  ['theory', 'Theory'],
  ['video', 'Video'],
  ['game', 'Game'],
  ['quiz', 'Quiz'],
] as const;

const STATE_LABEL: Record<StepState, string> = { done: 'done', current: 'in progress', todo: 'not started' };

export function JourneySteps({
  journey,
}: {
  journey: Record<'theory' | 'video' | 'game' | 'quiz', StepState>;
}) {
  const summary = STEPS.map(([k, l]) => `${l} ${STATE_LABEL[journey[k]]}`).join(', ');
  return (
    <ol className="flex items-center gap-1" aria-label={summary}>
      {STEPS.map(([k, l], i) => {
        const s = journey[k];
        return (
          <li key={k} className="flex items-center gap-1" aria-hidden>
            {i > 0 && <span className={cn('h-px w-2.5', s === 'todo' ? 'bg-line' : 'bg-success/50')} />}
            <span
              title={`${l}: ${STATE_LABEL[s]}`}
              className={cn(
                'inline-flex h-[22px] items-center gap-1 rounded-full px-2 text-[11px] font-semibold',
                s === 'done' && 'bg-success-bg text-success',
                s === 'current' && 'bg-info-bg text-info ring-1 ring-info/40',
                s === 'todo' && 'bg-neutral-bg text-neutral',
              )}
            >
              {s === 'done' && <Check className="h-3 w-3" strokeWidth={3} />}
              {l}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
