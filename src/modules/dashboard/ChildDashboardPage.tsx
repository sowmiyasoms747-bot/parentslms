import { Award, BookOpen, ChevronRight, ClipboardCheck, Flame, Star, Trophy, Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ActivityTile } from '@/components/common/ActivityTile';
import { Avatar } from '@/components/common/Avatar';
import { KpiCard } from '@/components/common/KpiCard';
import { Notice } from '@/components/common/Notice';
import { ProgressBar } from '@/components/common/Progress';
import { QueryView } from '@/components/common/QueryView';
import { EmptyState } from '@/components/common/States';
import { StatusChip } from '@/components/common/StatusChip';
import { SegmentedControl } from '@/components/common/Tabs';
import { ChartCard } from '@/components/charts/ChartCard';
import { MinutesChart } from '@/components/charts/MinutesChart';
import { Card, CardHeader } from '@/components/ui/card';
import { useApi } from '@/hooks/useApi';
import { useUrlParam } from '@/hooks/useUrlState';
import { t } from '@/i18n/en';
import { useBreadcrumbs, useRouteChild } from '@/layouts/ParentContext';
import { WorkStatusChip } from '@/modules/results/WorkStatusChip';
import type { RangeKey } from '@/types';
import { dashboardService } from './service';

const RANGES = [
  { value: 'week', label: 'This week' },
  { value: 'last', label: 'Last week' },
  { value: 'term', label: 'This term' },
];

export function ChildDashboardPage() {
  const child = useRouteChild();
  const [rangeParam, setRange] = useUrlParam('range', 'week');
  const range = (RANGES.some((r) => r.value === rangeParam) ? rangeParam : 'week') as RangeKey;
  const rangeLabel = RANGES.find((r) => r.value === range)!.label.toLowerCase();
  useBreadcrumbs([
    { label: 'Home', to: '/parent' },
    { label: child.firstName, to: `/parent/c/${child.id}` },
    { label: 'Dashboard' },
  ]);
  const q = useApi(() => dashboardService.get(child.id, range), ['dashboard', child.id, range]);
  const base = `/parent/c/${child.id}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <Avatar name={child.fullName} color={child.avatarColor} size={48} />
          <div>
            <h1 className="font-heading text-[22px] font-bold text-ink sm:text-title">
              {child.firstName}&rsquo;s {range === 'term' ? 'term' : 'week'}
            </h1>
            <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
              {child.classLabel} · {child.schoolName}
              <StatusChip tone="info" dot={false}>
                {child.band}
              </StatusChip>
              <span>· Last active {child.lastActive}</span>
            </p>
          </div>
        </div>
        <SegmentedControl label="Time range" items={RANGES} value={range} onChange={setRange} />
      </div>

      <QueryView q={q}>
        {(d) => (
          <>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <KpiCard
                label="Lessons completed"
                value={d.kpis.lessonsCompleted}
                sub={d.kpis.lessonsNote}
                icon={<BookOpen />}
                to={`${base}/progress`}
                subTone={d.kpis.lessonsNote.startsWith('+') ? 'success' : 'muted'}
              />
              <KpiCard
                label="Due work"
                value={d.kpis.dueCount}
                sub={d.kpis.overdueCount ? `${d.kpis.overdueCount} overdue` : 'Nothing overdue'}
                subTone={d.kpis.overdueCount ? 'error' : 'success'}
                icon={<ClipboardCheck />}
                to={`${base}/results?status=due`}
              />
              <KpiCard
                label="Latest result"
                value={d.kpis.latestResult ? `${d.kpis.latestResult.percent}%` : '—'}
                sub={
                  d.kpis.latestResult
                    ? `${d.kpis.latestResult.title} · ${d.kpis.latestResult.marks}`
                    : 'No results published yet'
                }
                icon={<Trophy />}
                to={d.kpis.latestResult ? `${base}/results/${d.kpis.latestResult.workId}` : `${base}/results`}
              />
              <KpiCard
                label="Live classes joined"
                value={`${d.kpis.liveJoined} of ${d.kpis.liveTotal}`}
                sub="Participation in ALS live classes"
                icon={<Video />}
                to={`${base}/live`}
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <ChartCard
                title={range === 'term' ? 'Learning this term' : `Learning ${rangeLabel}`}
                subtitle={
                  range === 'term' ? 'Average minutes per day, by month' : 'Minutes of learning per day'
                }
                summary={d.minutesCaption}
              >
                <MinutesChart data={d.minutes} />
                <ul className="mt-5 space-y-4 border-t border-line pt-4">
                  {d.subjects.map((s) => (
                    <li key={s.id}>
                      <Link
                        to={`${base}/progress?subject=${s.id}`}
                        className="group block rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-semibold text-ink group-hover:text-primary">
                            {s.name}
                          </span>
                          <span className="text-sm font-semibold text-ink">{s.percent}%</span>
                        </div>
                        <p className="mb-1.5 truncate text-[12.5px] text-muted">
                          {s.currentChapter} · {s.currentLesson}
                        </p>
                        <ProgressBar value={s.percent} label={`${s.name} ${s.percent}% complete`} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </ChartCard>

              <div className="space-y-4">
                <Card>
                  <CardHeader
                    title="Due and upcoming"
                    action={
                      <Link
                        to={`${base}/results`}
                        className="text-[13px] font-semibold text-primary hover:underline"
                      >
                        All work
                      </Link>
                    }
                  />
                  {d.due.length === 0 ? (
                    <EmptyState title="Nothing due" body={`No work due ${rangeLabel}.`} className="py-6" />
                  ) : (
                    <ul className="divide-y divide-line px-5 pb-3 pt-2">
                      {d.due.map((w) => (
                        <li key={w.id} className="flex items-center gap-3 py-2.5">
                          <ActivityTile
                            kind={w.type === 'exam' ? 'exam' : w.type === 'quiz' ? 'quiz' : 'assignment'}
                            size={32}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-ink">{w.title}</span>
                            <span className="block text-[12.5px] text-muted">
                              {w.subject} · {w.dateLabel}
                            </span>
                          </span>
                          <WorkStatusChip work={w} />
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
                <Card>
                  <CardHeader title="Next live class" />
                  {d.nextLive ? (
                    <Link
                      to={`${base}/live`}
                      className="mx-5 mb-5 mt-3 flex items-center gap-3 rounded-control bg-bg p-3 hover:bg-info-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <ActivityTile kind="live" size={36} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">
                          {d.nextLive.title}
                        </span>
                        <span className="block text-[12.5px] text-muted">
                          {d.nextLive.dateLabel}, {d.nextLive.timeLabel} · {d.nextLive.teacher}
                        </span>
                      </span>
                      {d.nextLive.isToday && <StatusChip tone="info">Today</StatusChip>}
                    </Link>
                  ) : (
                    <EmptyState title="No live classes this week" className="py-6" />
                  )}
                </Card>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader
                  title="Latest results"
                  subtitle="Published results only"
                  action={
                    <Link
                      to={`${base}/results?status=published`}
                      className="text-[13px] font-semibold text-primary hover:underline"
                    >
                      All results
                    </Link>
                  }
                />
                {d.latestResults.length === 0 ? (
                  <EmptyState title="No results published yet" className="py-6" />
                ) : (
                  <ul className="divide-y divide-line px-5 pb-3 pt-2">
                    {d.latestResults.map((w) => (
                      <li key={w.id}>
                        <Link
                          to={`${base}/results/${w.id}`}
                          className="group flex items-center gap-3 py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <ActivityTile kind="results" size={32} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-ink group-hover:text-primary">
                              {w.title}
                            </span>
                            <span className="block text-[12.5px] text-muted">
                              {w.subject} · {w.dateLabel}
                            </span>
                          </span>
                          <span className="font-heading text-[15px] font-bold text-ink">
                            {w.marks!.scored}/{w.marks!.max}
                          </span>
                          <ChevronRight aria-hidden className="h-4 w-4 text-muted/60" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
              <Card>
                <CardHeader
                  title="Achievements"
                  action={
                    <Link
                      to={`${base}/achievements`}
                      className="text-[13px] font-semibold text-primary hover:underline"
                    >
                      View all
                    </Link>
                  }
                />
                <dl className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">
                  {[
                    {
                      icon: <Star className="text-accent" />,
                      label: 'XP',
                      value: d.achievements.xp.toLocaleString('en-IN'),
                    },
                    {
                      icon: <Award className="text-primary" />,
                      label: 'Level',
                      value: `${d.achievements.level} · ${d.achievements.levelName}`,
                    },
                    {
                      icon: <Flame className="text-error" />,
                      label: 'Streak',
                      value: `${d.achievements.streak} days`,
                    },
                    {
                      icon: <Trophy className="text-success" />,
                      label: 'Badges',
                      value: d.achievements.badgesEarned,
                    },
                  ].map((x) => (
                    <div key={x.label} className="rounded-control bg-bg p-3">
                      <dt className="flex items-center gap-1.5 text-[12px] text-muted [&_svg]:h-4 [&_svg]:w-4">
                        {x.icon} {x.label}
                      </dt>
                      <dd className="mt-1 font-heading text-[16px] font-bold text-ink">{x.value}</dd>
                    </div>
                  ))}
                </dl>
              </Card>
            </div>
            <Notice tone="neutral">{t.notices.alsOnly}</Notice>
          </>
        )}
      </QueryView>
    </div>
  );
}
