import { cn } from '@/utils/cn';
import { initials } from '@/utils/format';

export function Avatar({
  name,
  color,
  src,
  size = 36,
  className,
  ring,
}: {
  name: string;
  color: string;
  src?: string;
  size?: number;
  className?: string;
  ring?: boolean;
}) {
  const style = { width: size, height: size, backgroundColor: color, fontSize: Math.round(size * 0.38) };
  return src ? (
    <img
      src={src}
      alt=""
      style={style}
      className={cn('shrink-0 rounded-full object-cover', ring && 'ring-2 ring-white', className)}
    />
  ) : (
    <span
      aria-hidden
      style={style}
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white',
        ring && 'ring-2 ring-white',
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
