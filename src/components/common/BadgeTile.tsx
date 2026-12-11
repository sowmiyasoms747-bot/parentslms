import { BookOpen, Clock, Flame, HelpCircle, Lock, PieChart, Shapes, Hash } from 'lucide-react';
import type { Badge } from '@/types';
import { cn } from '@/utils/cn';

const ICONS = {
  clock: Clock,
  shape: Shapes,
  flame: Flame,
  quiz: HelpCircle,
  book: BookOpen,
  number: Hash,
  fraction: PieChart,
};

export function BadgeTile({ badge }: { badge: Badge }) {
  const Icon = ICONS[badge.icon];
  return (
    <div
      className={cn(
        'flex flex-col items-center rounded-card border p-3 text-center',
        badge.earned ? 'border-line bg-surface' : 'border-dashed border-line bg-bg',
      )}
    >
      <span
        className={cn(
          'relative mb-2 flex h-12 w-12 items-center justify-center rounded-full',
          badge.earned ? 'bg-success-bg text-success' : 'bg-neutral-bg text-neutral/60',
        )}
      >
        <Icon aria-hidden className="h-6 w-6" />
        {!badge.earned && (
          <span className="absolute -bottom-0.5 -right-0.5 rounded-full bg-surface p-0.5">
            <Lock aria-hidden className="h-3.5 w-3.5 text-neutral" />
          </span>
        )}
      </span>
      <p className={cn('text-[13px] font-semibold', badge.earned ? 'text-ink' : 'text-muted')}>
        {badge.name}
      </p>
      <p className="mt-0.5 text-[11.5px] text-muted">
        {badge.earned ? (
          `Earned ${badge.earnedOn}`
        ) : (
          <>
            <span className="sr-only">Locked. </span>
            {badge.hint}
          </>
        )}
      </p>
    </div>
  );
}
