import { cn } from '@/utils/cn';

/** ALS emblem from the official logo, on a white tile so the navy letters read on any background. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-white p-0.5 shadow-sm',
        className,
      )}
      aria-hidden
    >
      <img src="/brand/als-emblem.png" alt="" className="h-full w-full object-contain" draggable={false} />
    </span>
  );
}

export function Logo({ dark = false, subtitle }: { dark?: boolean; subtitle?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <LogoMark />
      <span className="min-w-0 leading-tight">
        <span className={cn('block font-heading text-[17px] font-bold', dark ? 'text-white' : 'text-navy')}>
          AL<span className="text-accent">S</span>
        </span>
        {subtitle && (
          <span className={cn('block truncate text-[12px]', dark ? 'text-white/70' : 'text-muted')}>
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}

/** ALS hedgehog mascot. variant 3 = welcoming (login, overview), variant 2 = celebrating (link success). */
export function Mascot({ variant = 3, className }: { variant?: 2 | 3; className?: string }) {
  return (
    <span className={cn('relative inline-block h-28 w-28', className)}>
      <img
        src="/brand/mascot-hedgehog.png"
        alt="ALS hedgehog mascot"
        className="h-full w-full object-contain object-bottom"
        draggable={false}
      />
      {variant === 2 && (
        <svg viewBox="0 0 120 120" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <g fill="#F39C12">
            <path d="M8 14 l3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1z" />
            <path d="M104 8 l2 5 5 .7 -3.6 3.5 .8 5 -4.2 -2.5 -4.4 2.5 .9 -5 -3.6 -3.5 5 -.7z" />
            <circle cx="112" cy="40" r="2.5" />
            <circle cx="6" cy="48" r="2" />
          </g>
        </svg>
      )}
    </span>
  );
}
