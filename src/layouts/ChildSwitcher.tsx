import { Check, ChevronsUpDown, Clock, Home, UserPlus } from 'lucide-react';
import { useRef, useState, type KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Avatar } from '@/components/common/Avatar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { t } from '@/i18n/en';
import { cn } from '@/utils/cn';
import { switchChildPath, useParent } from './ParentContext';

/** 03c: linked children, greyed pending requests, footer links. Arrow keys move between items. */
export function ChildSwitcher({
  variant = 'sidebar',
  onNavigate,
}: {
  variant?: 'sidebar' | 'compact' | 'page';
  onNavigate?: () => void;
}) {
  const { children, pendingRequests, currentChild } = useParent();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const listRef = useRef<HTMLDivElement>(null);

  const choose = (id: string) => {
    setOpen(false);
    onNavigate?.();
    navigate(switchChildPath(location.pathname, location.search, id));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const items = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>('[data-switch-item]:not([aria-disabled="true"])') ?? [],
    );
    const i = items.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    const n =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? items.length - 1
          : (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[n]?.focus();
  };

  if (!currentChild) {
    return (
      <Link
        to="/parent/link"
        onClick={onNavigate}
        className={cn(
          'flex items-center gap-2.5 rounded-control border border-dashed px-3 py-2.5 text-[13px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
          variant === 'page'
            ? 'border-primary/40 text-primary'
            : 'border-white/30 text-white/90 hover:bg-white/10',
          variant === 'compact' && 'justify-center px-0',
        )}
        aria-label={t.switcher.linkAnother}
      >
        <UserPlus className="h-4 w-4" />
        {variant !== 'compact' && t.switcher.linkAnother}
      </Link>
    );
  }

  const trigger =
    variant === 'compact' ? (
      <button
        type="button"
        aria-label={`${t.switcher.label}. Current: ${currentChild.fullName}`}
        className="mx-auto flex rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <Avatar name={currentChild.fullName} color={currentChild.avatarColor} size={36} ring />
      </button>
    ) : (
      <button
        type="button"
        aria-label={`${t.switcher.label}. Current: ${currentChild.fullName}`}
        className={cn(
          'flex w-full items-center gap-2.5 rounded-control px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2',
          variant === 'sidebar'
            ? 'bg-white/10 text-white hover:bg-white/15 focus-visible:ring-white'
            : 'border border-line bg-surface text-ink shadow-card focus-visible:ring-primary',
        )}
      >
        <Avatar name={currentChild.fullName} color={currentChild.avatarColor} size={34} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{currentChild.fullName}</span>
          <span
            className={cn(
              'block truncate text-[12px]',
              variant === 'sidebar' ? 'text-white/70' : 'text-muted',
            )}
          >
            {currentChild.classLabel} · {currentChild.schoolShortName}
          </span>
        </span>
        <ChevronsUpDown
          aria-hidden
          className={cn('h-4 w-4 shrink-0', variant === 'sidebar' ? 'text-white/70' : 'text-muted')}
        />
      </button>
    );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        side={variant === 'page' ? 'bottom' : 'right'}
        align="start"
        className="w-[300px] p-1.5"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          listRef.current?.querySelector<HTMLElement>('[data-current="true"]')?.focus();
        }}
      >
        <div ref={listRef} onKeyDown={onKeyDown} role="menu" aria-label={t.switcher.label}>
          <p className="px-2.5 pb-1 pt-1.5 text-th font-semibold uppercase text-muted">Your children</p>
          {children.map((c) => {
            const active = c.id === currentChild.id;
            return (
              <button
                key={c.id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                data-switch-item
                data-current={active}
                onClick={() => choose(c.id)}
                className="flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left hover:bg-bg focus-visible:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Avatar name={c.fullName} color={c.avatarColor} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{c.fullName}</span>
                  <span className="block truncate text-[12px] text-muted">
                    {c.classLabel} · {c.schoolName}
                  </span>
                </span>
                {active && <Check aria-hidden className="h-4 w-4 text-primary" />}
              </button>
            );
          })}
          {pendingRequests.map((r) => (
            <div
              key={r.id}
              role="menuitem"
              aria-disabled="true"
              data-switch-item
              className="flex cursor-not-allowed items-center gap-2.5 rounded-[9px] px-2.5 py-2 opacity-60"
              title="This request is waiting for the school. You cannot open it yet."
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-bg text-neutral">
                <Clock aria-hidden className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1 text-[12.5px] text-muted">
                Request {r.id} · {r.schoolName} ·{' '}
                {r.status === 'verifying' ? 'waiting for your code' : t.switcher.waiting}
              </span>
            </div>
          ))}
          <div className="my-1 h-px bg-line" />
          <Link
            to="/parent/link"
            role="menuitem"
            data-switch-item
            onClick={() => {
              setOpen(false);
              onNavigate?.();
            }}
            className="flex items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-sm font-semibold text-primary hover:bg-bg focus-visible:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <UserPlus aria-hidden className="h-4 w-4" /> {t.switcher.linkAnother}
          </Link>
          <Link
            to="/parent"
            role="menuitem"
            data-switch-item
            onClick={() => {
              setOpen(false);
              onNavigate?.();
            }}
            className="flex items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-sm font-semibold text-ink hover:bg-bg focus-visible:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Home aria-hidden className="h-4 w-4 text-muted" /> {t.switcher.overview}
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
