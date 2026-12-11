import { Clock, Lightbulb, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Notice } from '@/components/common/Notice';
import { ErrorState, PageSkeleton } from '@/components/common/States';
import { StatusChip } from '@/components/common/StatusChip';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useApi } from '@/hooks/useApi';
import { t } from '@/i18n/en';
import { OnboardingLayout } from '@/layouts/OnboardingLayout';
import { invalidate } from '@/store/ui';
import { SchoolDecisionPanel } from './SchoolDecisionPanel';
import { linkService } from './service';

/** 02c: no contact match, so the request waits for the school. */
export function LinkPendingPage() {
  const { requestId = '' } = useParams();
  const navigate = useNavigate();
  const q = useApi(() => linkService.get(requestId), ['link-request', requestId]);
  const [confirmCancel, setConfirmCancel] = useState(false);

  if (q.error)
    return (
      <OnboardingLayout step={2}>
        <ErrorState error={q.error} onRetry={q.retry} />
      </OnboardingLayout>
    );
  if (!q.data)
    return (
      <OnboardingLayout step={2}>
        <PageSkeleton kpis={0} />
      </OnboardingLayout>
    );
  const r = q.data;
  if (r.status === 'approved') return <Navigate to={`/parent/link/${r.id}/success`} replace />;
  if (r.status === 'verifying') return <Navigate to={`/parent/link/${r.id}/verify`} replace />;

  const closed = r.status === 'rejected' || r.status === 'cancelled' || r.status === 'expired';

  return (
    <OnboardingLayout step={2}>
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-heading text-[24px] font-bold text-ink">
              {r.status === 'rejected'
                ? 'The school did not approve this request'
                : r.status === 'cancelled'
                  ? 'Request cancelled'
                  : t.link.pendingTitle}
            </h1>
            <p className="mt-1 text-sm text-muted">
              {r.status === 'pending' ? t.link.pendingSub : 'You can send a new request at any time.'}
            </p>
          </div>
          <StatusChip
            tone={r.status === 'pending' ? 'warning' : r.status === 'rejected' ? 'error' : 'neutral'}
            icon={r.status === 'pending' ? <Clock className="h-3.5 w-3.5" /> : undefined}
          >
            {t.status[r.status]}
          </StatusChip>
        </div>

        <dl className="mt-5 grid gap-3 rounded-card border border-line p-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-[12px] text-muted">Request</dt>
            <dd className="font-semibold text-ink">{r.id}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted">School</dt>
            <dd className="font-semibold text-ink">{r.schoolName}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted">Student ID</dt>
            <dd className="font-semibold text-ink">{r.studentId}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted">Sent</dt>
            <dd className="font-semibold text-ink">{r.createdAt}</dd>
          </div>
        </dl>

        {r.status === 'rejected' && (
          <Notice tone="error" icon={<XCircle />} title="Reason from the school" className="mt-4">
            {r.reason}
          </Notice>
        )}

        {r.status === 'pending' && (
          <>
            <h2 className="mt-6 font-heading text-[16px] font-semibold text-ink">What happens next</h2>
            <ol className="mt-3 grid gap-3 sm:grid-cols-3">
              {t.link.next.map(([title, body], i) => (
                <li key={title} className="rounded-card border border-line p-4">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-info-bg text-[12px] font-bold text-primary">
                    {i + 1}
                  </span>
                  <p className="mt-2 text-sm font-semibold text-ink">{title}</p>
                  <p className="mt-0.5 text-[12.5px] text-muted">{body}</p>
                </li>
              ))}
            </ol>
          </>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          <Button asChild>
            <Link to="/parent">{t.link.goOverview}</Link>
          </Button>
          {r.status === 'pending' && (
            <Button variant="destructive-outline" onClick={() => setConfirmCancel(true)}>
              {t.link.cancelRequest}
            </Button>
          )}
          {closed && (
            <Button variant="secondary" asChild>
              <Link to="/parent/link">Send a new request</Link>
            </Button>
          )}
        </div>

        {r.status === 'pending' && (
          <>
            <Notice tone="info" icon={<Lightbulb />} className="mt-6">
              {t.link.pendingTip}
            </Notice>
            <div className="mt-4">
              <SchoolDecisionPanel
                request={r}
                onDecided={(res) => {
                  if (res.status === 'approved') navigate(`/parent/link/${res.id}/success`);
                  else q.retry();
                }}
              />
            </div>
          </>
        )}
      </Card>

      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title={`Cancel request ${r.id}?`}
        description={`The request to ${r.schoolName} for Student ID ${r.studentId} will be withdrawn. You can send a new one later.`}
        confirmLabel="Cancel request"
        cancelLabel="Keep request"
        destructive
        onConfirm={async () => {
          await linkService.cancel(r.id);
          invalidate();
          setConfirmCancel(false);
          toast.success(`Request ${r.id} cancelled`);
          q.retry();
        }}
      />
    </OnboardingLayout>
  );
}
