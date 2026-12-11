import type { ColumnDef } from '@tanstack/react-table';
import { ChevronRight, Download } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { JourneySteps } from '@/components/common/JourneySteps';
import { Notice } from '@/components/common/Notice';
import { PageHeader } from '@/components/common/PageHeader';
import { ProgressBar } from '@/components/common/Progress';
import { QueryView } from '@/components/common/QueryView';
import { EmptyState } from '@/components/common/States';
import { StatusChip } from '@/components/common/StatusChip';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { useApi } from '@/hooks/useApi';
import { useUrlParam } from '@/hooks/useUrlState';
import { t } from '@/i18n/en';
import { useBreadcrumbs, useRouteChild } from '@/layouts/ParentContext';
import type { Chapter, Subject } from '@/types';
import { cn } from '@/utils/cn';
import { downloadCsv } from '@/utils/download';
import { CHAPTER_TONE } from './chapterStatus';
import { progressService } from './service';

export function LearningProgressPage() {
  const child = useRouteChild();
  const navigate = useNavigate();
  const base = `/parent/c/${child.id}/progress`;
  useBreadcrumbs([
    { label: 'Home', to: '/parent' },
    { label: child.firstName, to: `/parent/c/${child.id}` },
    { label: t.nav.progress },
  ]);
  const q = useApi(() => progressService.get(child.id), ['progress', child.id]);
  const [subjectParam, setSubject] = useUrlParam('subject', '');

  const columns = useMemo<ColumnDef<Chapter, unknown>[]>(
    () => [
      {
        id: 'chapter',
        header: 'Chapter',
        accessorFn: (c) => c.no,
        cell: ({ row }) => (
          <Link
            to={`${base}/${row.original.subjectId}/c${row.original.no}`}
            className="font-semibold text-ink hover:text-primary hover:underline"
          >
            {row.original.no}. {row.original.title}
          </Link>
        ),
      },
      {
        id: 'journey',
        header: 'Journey',
        enableSorting: false,
        cell: ({ row }) => <JourneySteps journey={row.original.journey} />,
      },
      {
        id: 'progress',
        header: 'Progress',
        accessorKey: 'percent',
        cell: ({ row }) => (
          <div className="flex min-w-[120px] items-center gap-2">
            <ProgressBar
              value={row.original.percent}
              className="w-20"
              tone={row.original.percent === 100 ? 'success' : 'primary'}
            />
            <span className="text-[13px] font-semibold">{row.original.percent}%</span>
          </div>
        ),
      },
      {
        id: 'quiz',
        header: 'Quiz score',
        accessorFn: (c) => c.quizScore ?? '',
        cell: ({ row }) => row.original.quizScore ?? <span className="text-muted">—</span>,
      },
      {
        id: 'status',
        header: 'Status',
        accessorKey: 'status',
        cell: ({ row }) => (
          <StatusChip tone={CHAPTER_TONE[row.original.status]}>{t.status[row.original.status]}</StatusChip>
        ),
      },
      {
        id: 'open',
        header: () => <span className="sr-only">Open</span>,
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={`Open chapter ${row.original.no} details`}
            onClick={() => navigate(`${base}/${row.original.subjectId}/c${row.original.no}`)}
          >
            <ChevronRight />
          </Button>
        ),
      },
    ],
    [base, navigate],
  );

  return (
    <QueryView q={q}>
      {(d) => {
        const subject: Subject = d.subjects.find((s) => s.id === subjectParam) ?? d.subjects[0]!;
        const chapters = d.chapters.filter((c) => c.subjectId === subject.id);
        const exportCsv = () => {
          downloadCsv(
            `${child.firstName.toLowerCase()}-learning-progress.csv`,
            [
              'Student ID',
              'Subject',
              'Chapter',
              'Title',
              'Progress %',
              'Theory',
              'Video',
              'Game',
              'Quiz',
              'Quiz score',
              'Status',
            ],
            d.chapters.map((c) => [
              child.id,
              d.subjects.find((s) => s.id === c.subjectId)?.name ?? c.subjectId,
              c.no,
              c.title,
              c.percent,
              c.journey.theory,
              c.journey.video,
              c.journey.game,
              c.journey.quiz,
              c.quizScore ?? '',
              t.status[c.status],
            ]),
          );
          toast.success('CSV downloaded');
        };
        return (
          <div className="space-y-6">
            <PageHeader
              title={t.nav.progress}
              subtitle={`${child.fullName} · ${child.classLabel} · CBSE syllabus 2026–27. Read-only.`}
              actions={
                <Button variant="secondary" onClick={exportCsv}>
                  <Download /> Export CSV
                </Button>
              }
            />
            <div role="tablist" aria-label="Subjects" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {d.subjects.map((s) => {
                const active = s.id === subject.id;
                return (
                  <button
                    key={s.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setSubject(s.id)}
                    className={cn(
                      'rounded-card border bg-surface p-4 text-left shadow-card transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                      active ? 'border-primary ring-1 ring-primary' : 'border-line hover:border-primary/40',
                    )}
                  >
                    <div className="flex items-baseline justify-between">
                      <span className="font-heading text-[16px] font-semibold text-ink">{s.name}</span>
                      <span className="font-heading text-[20px] font-bold text-ink">{s.percent}%</span>
                    </div>
                    <p className="text-[12.5px] text-muted">{s.teacher}</p>
                    <ProgressBar value={s.percent} className="my-3" label={`${s.name} ${s.percent}%`} />
                    <p className="text-[12.5px] text-muted">
                      {s.lessonsDone} of {s.lessonsTotal} lessons · avg quiz {s.avgQuiz ?? '—'}%
                    </p>
                  </button>
                );
              })}
            </div>
            <Card>
              <CardHeader
                title={`${subject.name} · chapters`}
                subtitle={`Now on ${subject.currentChapter}: ${subject.currentLesson}`}
              />
              <div className="mt-4">
                <DataTable
                  label={`${subject.name} chapters`}
                  columns={columns}
                  data={chapters}
                  getRowId={(c) => c.id}
                  empty={
                    <EmptyState
                      title="No chapters yet"
                      body="Chapters appear when the school assigns them."
                    />
                  }
                  mobileCard={(c) => (
                    <Link to={`${base}/${c.subjectId}/c${c.no}`} className="block space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-ink">
                          {c.no}. {c.title}
                        </span>
                        <StatusChip tone={CHAPTER_TONE[c.status]}>{t.status[c.status]}</StatusChip>
                      </div>
                      <JourneySteps journey={c.journey} />
                      <div className="flex items-center gap-2">
                        <ProgressBar value={c.percent} className="flex-1" />
                        <span className="text-[13px] font-semibold">{c.percent}%</span>
                        {c.quizScore && <span className="text-[12.5px] text-muted">Quiz {c.quizScore}</span>}
                      </div>
                    </Link>
                  )}
                />
              </div>
            </Card>
            <Notice tone="info">{t.notices.completionRule}</Notice>
          </div>
        );
      }}
    </QueryView>
  );
}
