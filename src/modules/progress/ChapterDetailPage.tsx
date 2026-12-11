import { ArrowLeft, MessageSquareQuote } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ActivityTile } from '@/components/common/ActivityTile';
import { ReadOnlyNotice } from '@/components/common/Notice';
import { PageHeader } from '@/components/common/PageHeader';
import { ProgressBar, ProgressRing } from '@/components/common/Progress';
import { QueryView } from '@/components/common/QueryView';
import { StatusChip } from '@/components/common/StatusChip';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { useApi } from '@/hooks/useApi';
import { t } from '@/i18n/en';
import { useBreadcrumbs, useRouteChild } from '@/layouts/ParentContext';
import type { Lesson } from '@/types';
import { CHAPTER_TONE } from './chapterStatus';
import { progressService } from './service';

const LESSON_STATUS: Record<Lesson['status'], { tone: 'success' | 'info' | 'neutral'; label: string }> = {
  done: { tone: 'success', label: 'Completed' },
  in_progress: { tone: 'info', label: 'In progress' },
  not_started: { tone: 'neutral', label: 'Not started' },
};

export function ChapterDetailPage() {
  const child = useRouteChild();
  const { subjectId = '', chapterId = '' } = useParams();
  const q = useApi(
    () => progressService.chapter(child.id, subjectId, chapterId),
    ['chapter', child.id, subjectId, chapterId],
  );
  const back = `/parent/c/${child.id}/progress?subject=${subjectId}`;
  useBreadcrumbs([
    { label: 'Home', to: '/parent' },
    { label: child.firstName, to: `/parent/c/${child.id}` },
    { label: t.nav.progress, to: back },
    { label: q.data ? `${q.data.subject.name} · Ch ${q.data.chapter.no}` : 'Chapter' },
  ]);

  return (
    <QueryView q={q}>
      {(d) => (
        <div className="space-y-6">
          <PageHeader
            title={`Ch ${d.chapter.no} · ${d.chapter.title}`}
            subtitle={`${d.subject.name} · ${d.subject.teacher} · ${d.chapter.percent}% complete`}
            actions={
              <>
                <StatusChip tone={CHAPTER_TONE[d.chapter.status]}>{t.status[d.chapter.status]}</StatusChip>
                <Button variant="secondary" asChild>
                  <Link to={back}>
                    <ArrowLeft /> Back to {d.subject.name}
                  </Link>
                </Button>
              </>
            }
          />
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Card>
              <CardHeader title="Lessons" subtitle="Theory → Video → Game → Quiz" />
              <ul className="divide-y divide-line px-5 pb-3 pt-2">
                {d.lessons.map((l) => {
                  const st = LESSON_STATUS[l.status];
                  return (
                    <li key={l.id} className="flex items-center gap-3 py-3">
                      <ActivityTile kind={l.type} size={38} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-ink">{l.title}</p>
                        <p className="text-[12.5px] text-muted">{l.detail}</p>
                        {l.type === 'video' &&
                          l.percent !== undefined &&
                          l.percent > 0 &&
                          l.percent < 100 && (
                            <ProgressBar
                              value={l.percent}
                              className="mt-1.5 max-w-[200px]"
                              label={`Watched ${l.percent}%`}
                            />
                          )}
                      </div>
                      <StatusChip tone={st.tone}>{st.label}</StatusChip>
                    </li>
                  );
                })}
              </ul>
            </Card>
            <div className="space-y-4">
              <Card className="p-5">
                <h2 className="font-heading text-card font-semibold text-ink">Time spent</h2>
                <div className="mt-4 flex items-center gap-5">
                  <ProgressRing
                    value={Math.round((d.timeSpent.minutes / d.timeSpent.targetMinutes) * 100)}
                    label={`${d.timeSpent.minutes}m`}
                    sub={`of ~${d.timeSpent.targetMinutes}m`}
                  />
                  <dl className="space-y-2 text-sm">
                    <div>
                      <dt className="text-[12px] text-muted">Sessions</dt>
                      <dd className="font-semibold text-ink">{d.timeSpent.sessions}</dd>
                    </div>
                    <div>
                      <dt className="text-[12px] text-muted">Last opened</dt>
                      <dd className="font-semibold text-ink">{d.timeSpent.lastOpened}</dd>
                    </div>
                    <div>
                      <dt className="text-[12px] text-muted">Quiz</dt>
                      <dd className="font-semibold text-ink">{d.chapter.quizScore ?? 'Not attempted'}</dd>
                    </div>
                  </dl>
                </div>
              </Card>
              {d.teacherNote && (
                <Card className="p-5">
                  <h2 className="flex items-center gap-2 font-heading text-card font-semibold text-ink">
                    <MessageSquareQuote aria-hidden className="h-5 w-5 text-primary" /> From the teacher
                  </h2>
                  <blockquote className="mt-3 border-l-2 border-primary/40 pl-3 text-sm leading-6 text-ink">
                    “{d.teacherNote.text}”
                  </blockquote>
                  <p className="mt-2 text-[12.5px] text-muted">
                    {d.teacherNote.by} · {d.teacherNote.date}
                  </p>
                </Card>
              )}
              <ReadOnlyNotice>{t.notices.lessonsViewOnly}</ReadOnlyNotice>
            </div>
          </div>
        </div>
      )}
    </QueryView>
  );
}
