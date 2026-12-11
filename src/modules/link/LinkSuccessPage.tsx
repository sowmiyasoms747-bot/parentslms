import { CheckCircle2, Eye, EyeOff, UserPlus } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Avatar } from '@/components/common/Avatar';
import { Mascot } from '@/components/common/Brand';
import { ErrorState, PageSkeleton } from '@/components/common/States';
import { StatusChip } from '@/components/common/StatusChip';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useApi } from '@/hooks/useApi';
import { t } from '@/i18n/en';
import { OnboardingLayout } from '@/layouts/OnboardingLayout';
import { linkService } from './service';

/** 02d: linked. */
export function LinkSuccessPage() {
  const { requestId = '' } = useParams();
  const q = useApi(() => linkService.get(requestId), ['link-request', requestId]);

  if (q.error)
    return (
      <OnboardingLayout step={3}>
        <ErrorState error={q.error} onRetry={q.retry} />
      </OnboardingLayout>
    );
  if (!q.data)
    return (
      <OnboardingLayout step={3}>
        <PageSkeleton kpis={0} />
      </OnboardingLayout>
    );
  const r = q.data;
  if (r.status === 'pending') return <Navigate to={`/parent/link/${r.id}/pending`} replace />;
  if (r.status === 'verifying') return <Navigate to={`/parent/link/${r.id}/verify`} replace />;
  const s = r.student;
  if (!s) return <Navigate to="/parent/children" replace />;

  const lists = (
    <Card className="p-5">
      <h2 className="flex items-center gap-2 font-heading text-[15px] font-semibold text-ink">
        <Eye aria-hidden className="h-4 w-4 text-success" /> {t.link.canSee}
      </h2>
      <ul className="mt-2 space-y-1.5">
        {t.link.canSeeList.map((x) => (
          <li key={x} className="flex gap-2 text-[13px] text-muted">
            <CheckCircle2 aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" /> {x}
          </li>
        ))}
      </ul>
      <h2 className="mt-5 flex items-center gap-2 font-heading text-[15px] font-semibold text-ink">
        <EyeOff aria-hidden className="h-4 w-4 text-error" /> {t.link.cannotSee}
      </h2>
      <ul className="mt-2 space-y-1.5">
        {t.link.cannotSeeList.map((x) => (
          <li key={x} className="flex gap-2 text-[13px] text-muted">
            <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-error/70" /> {x}
          </li>
        ))}
      </ul>
    </Card>
  );

  return (
    <OnboardingLayout step={3} aside={lists}>
      <Card className="flex flex-col items-center p-8 text-center">
        <Mascot variant={2} className="h-32 w-32" />
        <h1 className="mt-3 font-heading text-[26px] font-bold text-ink">
          {t.link.successTitle(s.firstName)}
        </h1>
        <p className="mt-1 max-w-md text-sm text-muted">{t.link.successSub}</p>
        <div className="mt-6 flex w-full max-w-md items-center gap-3 rounded-card border border-line p-4 text-left">
          <Avatar name={s.fullName} color={s.avatarColor} size={44} />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink">{s.fullName}</p>
            <p className="text-[12.5px] text-muted">
              {s.classLabel} · {s.schoolName}
            </p>
            <p className="text-[12px] text-muted">{s.id}</p>
          </div>
          <StatusChip tone="success" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
            {r.status === 'approved' ? 'Approved' : 'Verified'}
          </StatusChip>
        </div>
        <p className="mt-2 text-[12px] text-muted">
          {r.id} ·{' '}
          {r.method === 'guardian_match' ? 'Guardian contact match + code' : 'Approved by the school admin'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button size="lg" asChild>
            <Link to={`/parent/c/${s.id}`}>{t.link.openDashboard}</Link>
          </Button>
          <Button size="lg" variant="secondary" asChild>
            <Link to="/parent/link">
              <UserPlus /> {t.link.linkAnother}
            </Link>
          </Button>
        </div>
      </Card>
    </OnboardingLayout>
  );
}
