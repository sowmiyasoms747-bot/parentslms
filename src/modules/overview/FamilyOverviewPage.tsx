import {
  Bell,
  CalendarClock,
  ChevronRight,
  ClipboardCheck,
  Trophy,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ActivityTile, type TileKind } from '@/components/common/ActivityTile';
import { Avatar } from '@/components/common/Avatar';
import { Mascot } from '@/components/common/Brand';
import { KpiCard } from '@/components/common/KpiCard';
import { Notice } from '@/components/common/Notice';
import { QueryView } from '@/components/common/QueryView';
import { EmptyState } from '@/components/common/States';
import { StatusChip } from '@/components/common/StatusChip';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useApi } from '@/hooks/useApi';
import { t } from '@/i18n/en';
import { useBreadcrumbs, useParent } from '@/layouts/ParentContext';
import { useSession } from '@/store/session';
import type { OverviewChildCard } from '@/types';
import { firstName } from '@/utils/format';
import { overviewService } from './service';

const ITEM_TILE: Record<OverviewChildCard['items'][number]['kind'], TileKind> = {
  due: 'assignment',
  result: 'results',
  live: 'live',
  awaiting: 'exam',
};

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function ChildCard({ card }: { card: OverviewChildCard }) {
  const c = card.child;
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start gap-3">
        <Avatar name={c.fullName} color={c.avatarColor} size={44} />
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-card font-semibold text-ink">{c.fullName}</h2>
          <p className="text-[13px] text-muted">
            {c.classLabel} · {c.schoolName}
          </p>
          <p className="text-[12px] text-muted">{c.id}</p>
        </div>
        <StatusChip tone="info" dot={false}>
          {c.band}
        </StatusChip>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ['Lessons this week', card.stats.lessonsWeek],
          ['Due this week', card.stats.due],
          ['Avg quiz', card.stats.avgQuiz],
          ['Live joined', card.stats.liveJoined],
        ].map(([label, value]) => (
          <div key={label} className="rounded-control bg-bg px-3 py-2">
            <dt className="text-[11.5px] text-muted">{label}</dt>
            <dd className="font-heading text-[18px] font-bold text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <ul className="mt-4 flex-1 divide-y divide-line">
        {card.items.length === 0 && (
          <li className="py-3 text-sm text-muted">Nothing needs your attention right now.</li>
        )}
        {card.items.map((it) => (
          <li key={it.id}>
            <Link
              to={it.to}
              className="group flex items-center gap-3 rounded py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ActivityTile kind={ITEM_TILE[it.kind]} size={32} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink group-hover:text-primary">
                  {it.title}
                </span>
                <span className="block truncate text-[12.5px] text-muted">{it.detail}</span>
              </span>
              {it.kind === 'due' && it.detail.includes('overdue') && (
                <StatusChip tone="error">Overdue</StatusChip>
              )}
              {it.kind === 'live' && <StatusChip tone="info">Today</StatusChip>}
              {it.kind === 'awaiting' && <StatusChip tone="warning">Awaiting release</StatusChip>}
              <ChevronRight aria-hidden className="h-4 w-4 text-muted/60" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button asChild>
          <Link to={`/parent/c/${c.id}`}>{t.link.openDashboard}</Link>
        </Button>
        <Button variant="secondary" asChild>
          <Link to={`/parent/c/${c.id}/results`}>Results</Link>
        </Button>
      </div>
    </Card>
  );
}

export function FamilyOverviewPage() {
  useBreadcrumbs([{ label: 'Home', to: '/parent' }, { label: t.nav.overview }]);
  const parent = useSession((s) => s.parent);
  const { pendingRequests } = useParent();
  const q = useApi(() => overviewService.get(), ['overview']);

  return (
    <QueryView q={q}>
      {(d) => (
        <div className="space-y-6">
          <section className="relative overflow-hidden rounded-card bg-gradient-to-r from-navy-start to-navy-deep p-6 text-white sm:p-7">
            <div className="relative z-10 max-w-[70%] sm:max-w-none">
              <h1 className="font-heading text-[22px] font-bold sm:text-title">
                {greeting()}, {firstName(parent?.fullName ?? '')}
              </h1>
              <p className="mt-1 text-sm text-white/80">
                {d.children.length === 0
                  ? 'Link a child to start following their learning.'
                  : `${d.children.length} ${d.children.length === 1 ? 'child' : 'children'} linked across ${d.schoolCount} ${d.schoolCount === 1 ? 'school' : 'schools'}. Here is what changed this week.`}
              </p>
              <Button variant="onDark" className="mt-4" asChild>
                <Link to="/parent/link">
                  <UserPlus /> {t.link.linkAnother}
                </Link>
              </Button>
            </div>
            <Mascot variant={3} className="absolute -bottom-2 right-4 h-28 w-28 sm:h-36 sm:w-36" />
          </section>

          {pendingRequests.length > 0 && (
            <Notice tone="warning" icon={<CalendarClock />}>
              {pendingRequests
                .map(
                  (r) =>
                    `${r.id} (${r.schoolName}) is ${r.status === 'verifying' ? 'waiting for your code' : 'waiting for the school'}`,
                )
                .join(' · ')}
              .{' '}
              <Link to="/parent/children" className="font-semibold underline">
                View requests
              </Link>
            </Notice>
          )}

          {d.children.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Users />}
                title="No children linked yet"
                body="Use the School ID and Student ID from your school's welcome slip. IDs alone never give access: we check your contact with the school first."
                action={
                  <Button asChild>
                    <Link to="/parent/link">Link a child</Link>
                  </Button>
                }
              />
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <KpiCard
                  label="Due this week"
                  value={d.kpis.dueThisWeek.count}
                  sub="Across all children"
                  icon={<ClipboardCheck />}
                  to={d.kpis.dueThisWeek.to}
                />
                <KpiCard
                  label="New results"
                  value={d.kpis.newResults.count}
                  sub="Published this week"
                  icon={<Trophy />}
                  to={d.kpis.newResults.to}
                  subTone="success"
                />
                <KpiCard
                  label="Live classes today"
                  value={d.kpis.liveToday.count}
                  sub="Participation only"
                  icon={<Video />}
                  to={d.kpis.liveToday.to}
                />
                <KpiCard
                  label="Unread notices"
                  value={d.kpis.unreadNotices.count}
                  sub="Open notifications"
                  icon={<Bell />}
                  to={d.kpis.unreadNotices.to}
                />
              </div>
              <div className="grid gap-4 xl:grid-cols-2">
                {d.children.map((c) => (
                  <ChildCard key={c.child.id} card={c} />
                ))}
              </div>
              <p className="text-[12.5px] text-muted">{t.notices.alsOnly}</p>
            </>
          )}
        </div>
      )}
    </QueryView>
  );
}
