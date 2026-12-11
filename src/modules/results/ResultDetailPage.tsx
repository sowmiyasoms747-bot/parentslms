import { ArrowLeft, Download, Lock, MessageSquareQuote } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Notice } from '@/components/common/Notice';
import { PageHeader } from '@/components/common/PageHeader';
import { ProgressBar, ProgressRing } from '@/components/common/Progress';
import { QueryView } from '@/components/common/QueryView';
import { EmptyState } from '@/components/common/States';
import { StatusChip } from '@/components/common/StatusChip';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { useApi } from '@/hooks/useApi';
import { t } from '@/i18n/en';
import { useBreadcrumbs, useRouteChild } from '@/layouts/ParentContext';
import { resultsService } from './service';

export function ResultDetailPage() {
  const child = useRouteChild();
  const { workId = '' } = useParams();
  const back = `/parent/c/${child.id}/results`;
  const q = useApi(() => resultsService.detail(child.id, workId), ['result', child.id, workId]);
  useBreadcrumbs([
    { label: 'Home', to: '/parent' },
    { label: child.firstName, to: `/parent/c/${child.id}` },
    { label: t.nav.results, to: back },
    { label: q.data?.work.title ?? 'Result' },
  ]);

  if (q.error?.code === 'NOT_PUBLISHED' || q.error?.status === 404) {
    return (
      <Card>
        <EmptyState
          icon={<Lock />}
          title={q.error.code === 'NOT_PUBLISHED' ? t.states.notPublished : 'Result not found'}
          body={
            q.error.code === 'NOT_PUBLISHED'
              ? 'Marks and feedback appear here after the teacher publishes them. You will get a notification.'
              : 'This piece of work does not exist for this child.'
          }
          action={
            <Button asChild variant="secondary">
              <Link to={back}>
                <ArrowLeft /> Back to results
              </Link>
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <QueryView q={q}>
      {(d) => (
        <div className="space-y-6">
          <PageHeader
            title={d.work.title}
            subtitle={`${d.work.subject} · ${d.work.typeLabel} · ${d.work.dateLabel} · published ${d.publishedOn}`}
            actions={
              <>
                <Button variant="secondary" disabled title="PDF report download is unavailable in the demo">
                  <Download /> {t.notices.pdfUnavailable}
                </Button>
                <Button variant="ghost" asChild>
                  <Link to={back}>
                    <ArrowLeft /> Back
                  </Link>
                </Button>
              </>
            }
          />
          <Card className="flex flex-wrap items-center gap-6 p-5">
            <ProgressRing
              value={d.percent}
              size={112}
              stroke={10}
              sub={`${d.work.marks.scored} of ${d.work.marks.max}`}
              color="#0F7B4F"
            />
            <dl className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-5">
              {[
                ['Marks', `${d.work.marks.scored}/${d.work.marks.max}`],
                ['Grade', d.grade],
                ['Class average', `${d.classAverage}%`],
                ['Time taken', d.timeTakenMin ? `${d.timeTakenMin} min` : '—'],
                ['Attempt', d.attempt],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[12px] text-muted">{k}</dt>
                  <dd className="font-heading text-[18px] font-bold text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <Card>
              <CardHeader title="Section-wise marks" />
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[460px] text-sm">
                  <thead>
                    <tr className="border-y border-line bg-bg/60 text-left text-th font-semibold uppercase text-muted">
                      <th scope="col" className="px-5 py-2.5">
                        Section
                      </th>
                      <th scope="col" className="px-5 py-2.5">
                        Marks
                      </th>
                      <th scope="col" className="px-5 py-2.5">
                        Score
                      </th>
                      <th scope="col" className="px-5 py-2.5">
                        Marked by
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.sections.map((s) => (
                      <tr key={s.name} className="border-b border-line last:border-0">
                        <th scope="row" className="px-5 py-3 text-left font-semibold text-ink">
                          {s.name}
                        </th>
                        <td className="px-5 py-3">
                          {s.scored}/{s.max}
                        </td>
                        <td className="px-5 py-3">
                          <ProgressBar
                            value={Math.round((s.scored / s.max) * 100)}
                            className="w-24"
                            tone="success"
                          />
                        </td>
                        <td className="px-5 py-3">
                          <StatusChip tone={s.markedBy === 'Auto-marked' ? 'info' : 'neutral'} dot={false}>
                            {s.markedBy}
                          </StatusChip>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <div className="space-y-4">
              <Card className="p-5">
                <h2 className="font-heading text-card font-semibold">Topics to practise</h2>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {d.practise.map((p) => (
                    <StatusChip key={p} tone="warning">
                      {p}
                    </StatusChip>
                  ))}
                </div>
                <h2 className="mt-4 font-heading text-card font-semibold">Strengths</h2>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {d.strengths.map((p) => (
                    <StatusChip key={p} tone="success">
                      {p}
                    </StatusChip>
                  ))}
                </div>
              </Card>
              <Card className="p-5">
                <h2 className="flex items-center gap-2 font-heading text-card font-semibold">
                  <MessageSquareQuote aria-hidden className="h-5 w-5 text-primary" /> Teacher feedback
                </h2>
                {d.feedback ? (
                  <>
                    <blockquote className="mt-3 border-l-2 border-primary/40 pl-3 text-sm leading-6 text-ink">
                      “{d.feedback.text}”
                    </blockquote>
                    <p className="mt-2 text-[12.5px] text-muted">
                      {d.feedback.by} · {d.feedback.date}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-muted">
                    No written feedback for this one. It was auto-marked.
                  </p>
                )}
              </Card>
            </div>
          </div>
          <Notice tone="neutral">{t.notices.answerSheets}</Notice>
        </div>
      )}
    </QueryView>
  );
}
