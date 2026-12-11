import { cn } from '@/utils/cn';

export function ProgressBar({
  value,
  className,
  tone = 'primary',
  label,
}: {
  value: number;
  className?: string;
  tone?: 'primary' | 'success' | 'warning';
  label?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  const bar = { primary: 'bg-primary', success: 'bg-success', warning: 'bg-[#E0A030]' }[tone];
  return (
    <div
      role="progressbar"
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? `${v}%`}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-[#E8EDF5]', className)}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-600 motion-reduce:transition-none',
          bar,
        )}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

export function ProgressRing({
  value,
  size = 96,
  stroke = 9,
  label,
  sub,
  color = '#1650D8',
}: {
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
  sub?: string;
  color?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} role="img" aria-label={`${label ?? `${v}%`}${sub ? `, ${sub}` : ''}`}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#E8EDF5" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (v / 100) * c}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="transition-[stroke-dashoffset] duration-600 motion-reduce:transition-none"
        />
      </svg>
      <span aria-hidden className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-heading text-[20px] font-bold text-ink">{label ?? `${v}%`}</span>
        {sub && <span className="text-[11px] text-muted">{sub}</span>}
      </span>
    </div>
  );
}
