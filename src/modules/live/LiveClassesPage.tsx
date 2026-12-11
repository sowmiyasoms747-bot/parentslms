import type { ColumnDef } from '@tanstack/react-table';
import { BellRing, CalendarClock, Clock, PlayCircle, Users } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ActivityTile } from '@/components/common/ActivityTile';
import { KpiCard } from '@/components/common/KpiCard';
import { Notice } from '@/components/common/Notice';
import { PageHeader } from '@/components/common/PageHeader';
import { QueryView } from '@/components/common/QueryView';
import { EmptyState } from '@/components/common/States';
import { StatusChip, type Tone } from '@/components/common/StatusChip';
import { DataTable } from '@/components/tables/DataTable';
import { Card, CardHeader } from '@/components/ui/card';
import { useApi } from '@/hooks/useApi';
import { t } from '@/i18n/en';
import { useBreadcrumbs, useRouteChild } from '@/layouts/ParentContext';
import type { LiveHistoryItem, Participation } from '@/types';
import { liveService } from './service';

const PART_TONE: Record<Participation, Tone> = { joined: 'success', late: 'warning', not_joined: 'error' };

function RecordingChip({ r }: { r: LiveHistoryItem['recording'] }) {
  if (r.status === 'none') return <span className="text-muted">—</span>;
  if (r.status === 'not_watched') return <StatusChip tone="neutral">Not watched</StatusChip>;
  return <StatusChip tone="success">Watched {r.percent}%</StatusChip>;
}

export function LiveClassesPage() {
  const child = useRouteChild();
  useBreadcrumbs([
    { label: 'Home', to: '/parent' },
    { label: child.firstName, to: `/parent/c/${child.id}` },
    { label: t.nav.live },
  ]);
  const q = useApi(() => liveService.get(child.id), ['live', child.id]);

  const columns = useMemo<ColumnDef<LiveHistoryItem, unknown>[]>(
    () => [
      {
        id: 'title',
        header: 'Class',
        accessorKey: 'title',
        cell: ({ row }) => <span className="font-semibold text-ink">{row.original.title}</span>,
      },
      { id: 'subject', header: 'Subject', accessorKey: 'subject' },
      {
        id: 'date',
        header: 'Date',
        accessorKey: 'dateLabel',
        enableSorting: false,
        cell: ({ row }) => <span className="whitespace-nowrap">{row.original.dateLabel}</span>,
      },
      {
        id: 'times',
        header: 'Joined · left',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.joinedLabel ? (
            <span className="whitespace-nowrap">
              {row.original.joinedLabel} · {row.original.leftLabel}
            </span>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
      {
        id: 'minutes',
        header: 'Time in class',
        accessorFn: (h) => h.minutesInClass ?? -1,
        cell: ({ row }) =>
          row.original.minutesInClass !== null ? (
            `${row.original.minutesInClass}/${row.original.durationMin} min`
          ) : (
            <span className="text-muted">—</span>
          ),
      },
      {
        id: 'participation',
        header: 'Participation',
        accessorKey: 'participation',
        cell: ({ row }) => (
          <StatusChip tone={PART_TONE[row.original.participation]}>
            {t.status[row.original.participation]}
            {row.original.participation === 'late' && row.original.minutesLate
              ? ` (${row.original.minutesLate} min)`
              : ''}
          </StatusChip>
        ),
      },
      {
        id: 'recording',
        header: 'Recording',
        enableSorting: false,
        cell: ({ row }) => <RecordingChip r={row.original.recording} />,
      },
    ],
    [],
  );

  return (
    <QueryView q={q}>
      {(d) => (
        <div className="space-y-6">
          <PageHeader
            title={t.nav.live}
            subtitle={`${child.fullName}. Participation is recorded by the live-class provider.`}
          />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <KpiCard
              label="Upcoming"
              value={d.upcoming.length}
              sub={d.upcoming.some((u) => u.isToday) ? '1 today' : 'This week'}
              icon={<CalendarClock />}
            />
            <KpiCard
              label="Joined this term"
              value={`${d.term.joined} of ${d.term.total}`}
              sub={`${Math.round((d.term.joined / d.term.total) * 100)}% of live classes`}
              icon={<Users />}
            />
            <KpiCard
              label="Average time in class"
              value={`${d.term.avgMinutes} min`}
              sub="Per class joined"
              icon={<Clock />}
            />
            <KpiCard
              label="Recordings watched"
              value={d.term.recordingsWatched}
              sub={`Of ${d.term.recordingsAvailable} available`}
              icon={<PlayCircle />}
            />
          </div>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]">
            <Card>
              <CardHeader title="Upcoming" />
              {d.upcoming.length === 0 ? (
                <EmptyState title="No live classes this week" className="py-6" />
              ) : (
                <ul className="divide-y divide-line px-5 pb-2 pt-2">
                  {d.upcoming.map((u) => (
                    <li key={u.id} className="flex items-start gap-3 py-3">
                      <ActivityTile kind="live" size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-ink">{u.title}</p>
                        <p className="text-[12.5px] text-muted">
                          {u.dateLabel}, {u.timeLabel}
                        </p>
                        <p className="text-[12.5px] text-muted">
                          {u.subject} · {u.teacher}
                        </p>
                      </div>
                      {u.isToday && <StatusChip tone="info">Today</StatusChip>}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mx-5 mb-5">
                <Notice tone="info" icon={<BellRing />}>
                  Reminders follow your{' '}
                  <Link to="/parent/settings/notifications" className="font-semibold underline">
                    notification preferences
                  </Link>
                  . {child.firstName} joins from their own ALS account.
                </Notice>
              </div>
            </Card>
            <Card>
              <CardHeader
                title="Participation history"
                subtitle={`Joined late means more than ${d.lateThresholdMin} minutes after the start.`}
              />
              <div className="mt-3">
                <DataTable
                  label="Live class participation history"
                  columns={columns}
                  data={d.history}
                  getRowId={(h) => h.id}
                  empty={
                    <EmptyState
                      title="No live classes yet"
                      body="Past classes appear here with participation from the provider."
                    />
                  }
                  mobileCard={(h) => (
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-ink">{h.title}</span>
                        <StatusChip tone={PART_TONE[h.participation]}>{t.status[h.participation]}</StatusChip>
                      </div>
                      <p className="text-[12.5px] text-muted">
                        {h.subject} · {h.dateLabel}
                        {h.joinedLabel &&
                          ` · ${h.joinedLabel}–${h.leftLabel} (${h.minutesInClass}/${h.durationMin} min)`}
                      </p>
                      <RecordingChip r={h.recording} />
                    </div>
                  )}
                />
              </div>
            </Card>
          </div>
          <Notice tone="warning">{t.notices.liveParticipation}</Notice>
        </div>
      )}
    </QueryView>
  );
}
