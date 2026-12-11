import { Bell, Database, Eye, LogOut, Menu, Shield, User } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ActivityTile, type TileKind } from '@/components/common/ActivityTile';
import { Avatar } from '@/components/common/Avatar';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { LogoMark } from '@/components/common/Brand';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { t } from '@/i18n/en';
import { notificationsService } from '@/modules/notifications/service';
import { useSession } from '@/store/session';
import { invalidate } from '@/store/ui';
import type { AppNotification, NotificationCategory } from '@/types';
import { cn } from '@/utils/cn';
import { relativeTime } from '@/utils/format';
import { useParent } from './ParentContext';

export const CATEGORY_TILE: Record<NotificationCategory, TileKind> = {
  results: 'results',
  due: 'assignment',
  live: 'live',
  announcement: 'announcement',
  account: 'account',
  achievement: 'badge',
};

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      title={t.app.demoDataHint}
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-warning-bg px-2.5 py-1 text-[12px] font-semibold text-warning',
        className,
      )}
    >
      <Database aria-hidden className="h-3.5 w-3.5" />
      {t.app.demoData}
      <span className="sr-only">. {t.app.demoDataHint}</span>
    </span>
  );
}

export function ReadOnlyBadge({ className }: { className?: string }) {
  return (
    <span
      title={t.notices.readOnly}
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-info-bg px-2.5 py-1 text-[12px] font-semibold text-info',
        className,
      )}
    >
      <Eye aria-hidden className="h-3.5 w-3.5" />
      {t.app.readOnly}
    </span>
  );
}

export function useOpenNotification() {
  const navigate = useNavigate();
  return async (n: AppNotification) => {
    if (!n.read) {
      await notificationsService.markRead(n.id).catch(() => undefined);
      invalidate();
    }
    navigate(n.to);
  };
}

function NotificationBell() {
  const { notifications, unread, children } = useParent();
  const [open, setOpen] = useState(false);
  const openN = useOpenNotification();
  const latest = notifications.slice(0, 6);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`${t.header.notifications}${unread ? `, ${unread} unread` : ''}`}
          className="relative"
        >
          <Bell className="!h-5 !w-5" />
          {unread > 0 && (
            <span
              aria-hidden
              className="absolute right-1 top-1 min-w-[18px] rounded-full bg-error px-1 text-center text-[10.5px] font-bold leading-[18px] text-white"
            >
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] max-w-[calc(100vw-24px)] p-0">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <p className="font-heading text-[15px] font-semibold">{t.header.notifications}</p>
          <Button
            size="sm"
            variant="link"
            disabled={unread === 0}
            onClick={async () => {
              await notificationsService.markAllRead();
              invalidate();
            }}
          >
            {t.header.markAllRead}
          </Button>
        </div>
        <ul className="max-h-[360px] overflow-y-auto py-1">
          {latest.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-muted">{t.header.noNotifications}</li>
          )}
          {latest.map((n) => {
            const child = children.find((c) => c.id === n.studentId);
            return (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    void openN(n);
                  }}
                  className="flex w-full gap-3 px-4 py-2.5 text-left hover:bg-bg focus-visible:bg-bg focus-visible:outline-none"
                >
                  <ActivityTile kind={CATEGORY_TILE[n.category]} size={32} />
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        'block text-[13px] leading-5',
                        n.read ? 'text-ink' : 'font-semibold text-ink',
                      )}
                    >
                      {n.title}
                    </span>
                    <span className="block text-[12px] text-muted">
                      {child ? `${child.firstName} · ` : ''}
                      {relativeTime(n.createdAt)}
                    </span>
                  </span>
                  {!n.read && (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        <Link
          to="/parent/notifications"
          onClick={() => setOpen(false)}
          className="block border-t border-line px-4 py-2.5 text-center text-[13px] font-semibold text-primary hover:bg-bg"
        >
          {t.header.viewAll}
        </Link>
      </PopoverContent>
    </Popover>
  );
}

function ProfileMenu({ onLogout }: { onLogout: () => void }) {
  const parent = useSession((s) => s.parent);
  const navigate = useNavigate();
  if (!parent) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Account menu for ${parent.fullName}`}
          className="flex items-center gap-2.5 rounded-control p-1 pr-2 hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Avatar name={parent.fullName} color="#DB2777" src={parent.photoUrl} size={34} />
          <span className="hidden text-left leading-tight lg:block">
            <span className="block text-[13px] font-semibold text-ink">{parent.fullName}</span>
            <span className="block text-[12px] text-muted">{parent.email}</span>
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <div className="px-2.5 pb-2 pt-1.5">
          <p className="text-sm font-semibold">{parent.fullName}</p>
          <p className="text-[12px] text-muted">{parent.email}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate('/parent/settings/profile')}>
          <User /> {t.header.profile}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/parent/settings/security')}>
          <Shield /> {t.header.security}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onLogout} className="text-error [&_svg]:text-error">
          <LogOut /> {t.header.logout}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Header({
  onMenu,
  onLogout,
  isPhone,
}: {
  onMenu: () => void;
  onLogout: () => void;
  isPhone: boolean;
}) {
  const { crumbs } = useParent();
  return (
    <header className="sticky top-0 z-30 flex h-topbar shrink-0 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6">
      {isPhone && (
        <>
          <Button variant="ghost" size="icon" onClick={onMenu} aria-label={t.nav.menu}>
            <Menu className="!h-5 !w-5" />
          </Button>
          <LogoMark className="h-8 w-8 border border-line" />
        </>
      )}
      <div className="min-w-0 flex-1">{!isPhone && <Breadcrumbs items={crumbs} />}</div>
      <div className="flex items-center gap-1.5 sm:gap-2">
        <ReadOnlyBadge className="hidden md:inline-flex" />
        <DemoBadge />
        <NotificationBell />
        <ProfileMenu onLogout={onLogout} />
      </div>
    </header>
  );
}
