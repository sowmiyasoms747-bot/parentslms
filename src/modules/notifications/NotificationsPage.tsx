import { CheckCheck, Settings2 } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ActivityTile } from '@/components/common/ActivityTile';
import { Avatar } from '@/components/common/Avatar';
import { Notice } from '@/components/common/Notice';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState, TableSkeleton, EmptyState } from '@/components/common/States';
import { SegmentedControl, Tabs } from '@/components/common/Tabs';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useApi } from '@/hooks/useApi';
import { useUrlParam } from '@/hooks/useUrlState';
import { t } from '@/i18n/en';
import { CATEGORY_TILE, useOpenNotification } from '@/layouts/Header';
import { useBreadcrumbs, useParent } from '@/layouts/ParentContext';
import { invalidate } from '@/store/ui';
import type { AppNotification } from '@/types';
import { cn } from '@/utils/cn';
import { relativeTime } from '@/utils/format';
import { notificationsService } from './service';

const TABS: { value: string; label: string; match: (n: AppNotification) => boolean }[] = [
  { value: 'all', label: 'All', match: () => true },
  { value: 'unread', label: 'Unread', match: (n) => !n.read },
  { value: 'results', label: 'Results', match: (n) => n.category === 'results' },
  { value: 'due', label: 'Due work', match: (n) => n.category === 'due' },
  { value: 'live', label: 'Live classes', match: (n) => n.category === 'live' },
  { value: 'announcements', label: 'School announcements', match: (n) => n.category === 'announcement' },
  { value: 'account', label: 'Account', match: (n) => n.category === 'account' },
];

export function NotificationsPage() {
  useBreadcrumbs([{ label: 'Home', to: '/parent' }, { label: t.nav.notifications }]);
  const { children } = useParent();
  const q = useApi(() => notificationsService.list(), ['notifications']);
  const [tab, setTab] = useUrlParam('tab', 'all');
  const [childFilter, setChild] = useUrlParam('child', 'all');
  const openN = useOpenNotification();

  const byChild = useMemo(
    () => (q.data ?? []).filter((n) => childFilter === 'all' || n.studentId === childFilter),
    [q.data, childFilter],
  );
  const current = TABS.find((x) => x.value === tab) ?? TABS[0]!;
  const rows = byChild.filter(current.match);
  const unread = (q.data ?? []).filter((n) => !n.read).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.nav.notifications}
        subtitle="Updates about your children and your account. Tap one to open it."
        actions={
          <>
            <Button
              variant="secondary"
              disabled={unread === 0}
              onClick={async () => {
                await notificationsService.markAllRead();
                invalidate();
                toast.success('All notifications marked as read');
              }}
            >
              <CheckCheck /> {t.header.markAllRead}
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/parent/settings/notifications">
                <Settings2 /> Preferences
              </Link>
            </Button>
          </>
        }
      />
      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3 px-4 pt-3">
          <Tabs
            label="Notification type"
            value={current.value}
            onChange={setTab}
            className="min-w-0 flex-1"
            items={TABS.map((x) => ({
              value: x.value,
              label: x.label,
              count: byChild.filter(x.match).length,
            }))}
          />
        </div>
        {children.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 px-4 pt-4">
            <span className="text-[13px] font-semibold text-muted">Child</span>
            <SegmentedControl
              label="Filter by child"
              value={childFilter}
              onChange={setChild}
              items={[
                { value: 'all', label: children.length === 2 ? 'Both' : 'All' },
                ...children.map((c) => ({ value: c.id, label: c.firstName })),
              ]}
            />
          </div>
        )}
        <div className="mt-2">
          {q.error ? (
            <ErrorState error={q.error} onRetry={q.retry} />
          ) : !q.data ? (
            <TableSkeleton />
          ) : rows.length === 0 ? (
            <EmptyState
              title={tab === 'unread' ? 'You are all caught up' : 'No notifications here'}
              body="New updates will appear here."
            />
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((n) => {
                const child = children.find((c) => c.id === n.studentId);
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => void openN(n)}
                      className={cn(
                        'flex w-full items-start gap-3 px-4 py-3.5 text-left hover:bg-bg focus-visible:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
                        !n.read && 'bg-info-bg/40',
                      )}
                    >
                      <ActivityTile kind={CATEGORY_TILE[n.category]} />
                      <span className="min-w-0 flex-1">
                        <span className={cn('block text-sm text-ink', !n.read && 'font-semibold')}>
                          {n.title}
                        </span>
                        <span className="block text-[13px] text-muted">{n.detail}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        {child && (
                          <span title={child.fullName}>
                            <Avatar name={child.fullName} color={child.avatarColor} size={24} />
                            <span className="sr-only">{child.firstName}</span>
                          </span>
                        )}
                        <span className="w-[70px] text-right text-[12px] text-muted">
                          {relativeTime(n.createdAt)}
                        </span>
                        <span
                          className={cn('h-2 w-2 rounded-full', n.read ? 'bg-transparent' : 'bg-primary')}
                          aria-label={n.read ? undefined : 'Unread'}
                        />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>
      <Notice tone="neutral">{t.notices.noMessaging}</Notice>
    </div>
  );
}
