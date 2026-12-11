import type { ColumnDef } from '@tanstack/react-table';
import { Download, X } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { LockedValue, Notice } from '@/components/common/Notice';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState } from '@/components/common/States';
import { EmptyState } from '@/components/common/States';
import { FilterBar, SearchInput } from '@/components/common/SearchInput';
import { Tabs } from '@/components/common/Tabs';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/input';
import { useApi } from '@/hooks/useApi';
import { useUrlParam } from '@/hooks/useUrlState';
import { t } from '@/i18n/en';
import { useBreadcrumbs, useRouteChild } from '@/layouts/ParentContext';
import { NoAccessPage } from '@/routes/SystemPages';
import type { WorkItem } from '@/types';
import { downloadBlob } from '@/utils/download';
import { resultsCsv, resultsService } from './service';
import { isReleased, WorkStatusChip } from './WorkStatusChip';

const TABS = [
  { value: 'all', label: 'All', type: null },
  { value: 'assignments', label: 'Assignments', type: 'assignment' },
  { value: 'quizzes', label: 'Quizzes', type: 'quiz' },
  { value: 'exams', label: 'Exams', type: 'exam' },
] as const;

const STATUS_FILTERS: Record<string, { label: string; match: (w: WorkItem) => boolean }> = {
  due: { label: 'Due or overdue', match: (w) => ['overdue', 'due', 'submitted'].includes(w.status) },
  published: { label: 'Published', match: isReleased },
};

function Marks({ w }: { w: WorkItem }) {
  if (isReleased(w) && w.marks)
    return (
      <span className="font-semibold text-ink">
        {w.marks.scored}/{w.marks.max}
      </span>
    );
  if (w.status === 'awaiting_release') return <LockedValue />;
  return <span className="text-muted">—</span>;
}

export function ResultsPage() {
  const child = useRouteChild();
  const base = `/parent/c/${child.id}/results`;
  useBreadcrumbs([
    { label: 'Home', to: '/parent' },
    { label: child.firstName, to: `/parent/c/${child.id}` },
    { label: t.nav.results },
  ]);
  const q = useApi(() => resultsService.list(child.id), ['work', child.id]);
  const [tab, setTab] = useUrlParam('tab', 'all');
  const [search, setSearch] = useUrlParam('q', '');
  const [subject, setSubject] = useUrlParam('subject', '');
  const [term, setTerm] = useUrlParam('term', '');
  const [status, setStatus] = useUrlParam('status', '');

  const all = useMemo(() => q.data ?? [], [q.data]);
  const subjects = useMemo(
    () => Array.from(new Map(all.map((w) => [w.subjectId, w.subject])).entries()),
    [all],
  );
  const preTab = useMemo(
    () =>
      all.filter(
        (w) =>
          (!search || w.title.toLowerCase().includes(search.toLowerCase())) &&
          (!subject || w.subjectId === subject) &&
          (!term || w.term === term) &&
          (!STATUS_FILTERS[status] || STATUS_FILTERS[status].match(w)),
      ),
    [all, search, subject, term, status],
  );
  const current = TABS.find((x) => x.value === tab) ?? TABS[0];
  const rows = current.type ? preTab.filter((w) => w.type === current.type) : preTab;

  const columns = useMemo<ColumnDef<WorkItem, unknown>[]>(
    () => [
      {
        id: 'title',
        header: 'Work',
        accessorKey: 'title',
        cell: ({ row }) => <span className="font-semibold text-ink">{row.original.title}</span>,
      },
      { id: 'subject', header: 'Subject', accessorKey: 'subject' },
      { id: 'type', header: 'Type', accessorKey: 'typeLabel' },
      { id: 'date', header: 'Date', accessorKey: 'dateISO', cell: ({ row }) => row.original.dateLabel },
      {
        id: 'status',
        header: 'Status',
        accessorKey: 'statusLabel',
        cell: ({ row }) => <WorkStatusChip work={row.original} />,
      },
      {
        id: 'marks',
        header: 'Marks',
        accessorFn: (w) => (w.marks ? w.marks.scored / w.marks.max : -1),
        cell: ({ row }) => <Marks w={row.original} />,
      },
      {
        id: 'view',
        header: () => <span className="sr-only">Actions</span>,
        enableSorting: false,
        cell: ({ row }) =>
          isReleased(row.original) ? (
            <Button size="sm" variant="secondary" asChild>
              <Link to={`${base}/${row.original.id}`} aria-label={`View result for ${row.original.title}`}>
                View
              </Link>
            </Button>
          ) : null,
      },
    ],
    [base],
  );

  if (q.error?.status === 403) return <NoAccessPage inShell />;

  const exportCsv = () => {
    downloadBlob(
      `${child.firstName.toLowerCase()}-results.csv`,
      '﻿' + resultsCsv(rows),
      'text/csv;charset=utf-8',
    );
    toast.success('CSV downloaded. Only published marks are included.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.nav.results}
        subtitle={`${child.fullName}. Marks appear only after the teacher publishes them.`}
        actions={
          <Button variant="secondary" onClick={exportCsv} disabled={!q.data || rows.length === 0}>
            <Download /> Export CSV
          </Button>
        }
      />
      <Card>
        <div className="px-4 pt-3">
          <Tabs
            label="Work type"
            value={current.value}
            onChange={setTab}
            items={TABS.map((x) => ({
              value: x.value,
              label: x.label,
              count: x.type ? preTab.filter((w) => w.type === x.type).length : preTab.length,
            }))}
          />
        </div>
        <FilterBar>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search work"
            label="Search work"
            className="w-full sm:w-64"
          />
          <Select
            aria-label="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-auto min-w-[150px]"
          >
            <option value="">All subjects</option>
            {subjects.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Term"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="w-auto min-w-[130px]"
          >
            <option value="">All terms</option>
            <option>Term 1</option>
            <option>Term 2</option>
          </Select>
          {STATUS_FILTERS[status] && (
            <button
              type="button"
              onClick={() => setStatus('')}
              className="inline-flex items-center gap-1 rounded-full bg-info-bg px-3 py-1.5 text-[12.5px] font-semibold text-primary hover:bg-info-bg/70"
              aria-label={`Remove filter: ${STATUS_FILTERS[status].label}`}
            >
              {STATUS_FILTERS[status].label} <X aria-hidden className="h-3.5 w-3.5" />
            </button>
          )}
        </FilterBar>
        {q.error ? (
          <ErrorState error={q.error} onRetry={q.retry} />
        ) : (
          <DataTable
            label={`${child.firstName}'s work and results`}
            columns={columns}
            data={q.data ? rows : undefined}
            loading={q.loading}
            getRowId={(w) => w.id}
            initialSort={[{ id: 'date', desc: true }]}
            empty={
              <EmptyState
                title={
                  all.length === 0
                    ? 'No work yet'
                    : current.type === 'exam'
                      ? 'No exams match'
                      : 'No results match these filters'
                }
                body={
                  all.length === 0
                    ? 'Assignments and results appear here once teachers set them.'
                    : 'Try another tab or clear the filters.'
                }
              />
            }
            mobileCard={(w) => (
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-ink">{w.title}</span>
                  <Marks w={w} />
                </div>
                <p className="text-[12.5px] text-muted">
                  {w.subject} · {w.typeLabel} · {w.dateLabel}
                </p>
                <div className="flex items-center justify-between">
                  <WorkStatusChip work={w} />
                  {isReleased(w) && (
                    <Button size="sm" variant="secondary" asChild>
                      <Link to={`${base}/${w.id}`}>View</Link>
                    </Button>
                  )}
                </div>
              </div>
            )}
          />
        )}
      </Card>
      <Notice tone="neutral">
        “Hidden” marks stay with the school until the teacher releases them. They are not sent to this portal
        and are not in the CSV export.
      </Notice>
    </div>
  );
}
