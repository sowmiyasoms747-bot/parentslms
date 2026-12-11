import { ArrowLeft, CheckCircle2, Lock, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Notice } from '@/components/common/Notice';
import { ErrorState, PageSkeleton } from '@/components/common/States';
import { StatusChip } from '@/components/common/StatusChip';
import { OtpInput } from '@/components/forms/OtpInput';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { otpConfig } from '@/config/flags';
import { useApi } from '@/hooks/useApi';
import { useCountdown } from '@/hooks/useCountdown';
import { t } from '@/i18n/en';
import { OnboardingLayout } from '@/layouts/OnboardingLayout';
import { ApiError } from '@/services/http';
import { invalidate } from '@/store/ui';
import { mmss } from '@/utils/format';
import { linkService } from './service';

/** 02b: contact matches. Confirm with the one-time code. */
export function LinkVerifyPage() {
  const { requestId = '' } = useParams();
  const navigate = useNavigate();
  const q = useApi(() => linkService.get(requestId), ['link-request', requestId]);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState<string | null>(null);
  const [attempts, setAttempts] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const expiresIn = useCountdown(q.data?.otpExpiresAt);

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
  if (r.status === 'verified') return <Navigate to={`/parent/link/${r.id}/success`} replace />;
  if (r.status === 'pending') return <Navigate to={`/parent/link/${r.id}/pending`} replace />;

  const left = attempts ?? r.attemptsLeft ?? otpConfig.maxLinkAttempts;
  const expired = r.status !== 'verifying' || !!locked;

  const verify = async (value = code) => {
    if (value.length !== 6) {
      setError('Enter all 6 digits.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await linkService.verify(r.id, value);
      invalidate();
      toast.success('Child linked');
      navigate(`/parent/link/${r.id}/success`, { replace: true });
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.code === 'LINK_LOCKED') {
          setLocked(e.message);
          setAttempts(0);
          invalidate();
        } else {
          if (typeof e.data.attemptsLeft === 'number') setAttempts(e.data.attemptsLeft);
          setError(e.message);
        }
      } else setError('Could not verify the code.');
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <OnboardingLayout step={2}>
      <Card className="p-6">
        <h1 className="font-heading text-[24px] font-bold text-ink">{t.link.matchTitle}</h1>
        <p className="mt-1 text-sm text-muted">{t.link.matchSub}</p>
        <p className="mt-2 text-[12.5px] text-muted">
          Request {r.id} · {r.schoolName} · Student ID {r.studentId}
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-card border border-line p-4">
            <p className="text-[12.5px] font-semibold text-muted">{t.link.yourMobile}</p>
            <p className="mt-1 flex items-center gap-2 font-semibold text-ink">
              <Smartphone aria-hidden className="h-4 w-4 text-muted" /> {r.maskedParentMobile ?? '—'}
            </p>
          </div>
          <div className="rounded-card border border-success/30 bg-success-bg/50 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12.5px] font-semibold text-muted">{t.link.schoolContact}</p>
              <StatusChip tone="success" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                {t.link.match}
              </StatusChip>
            </div>
            <p className="mt-1 font-semibold text-ink">{r.maskedSchoolContact ?? '—'}</p>
          </div>
        </div>

        {expired ? (
          <div className="mt-6 space-y-4">
            <Notice tone="error" icon={<Lock />} title="This request has expired">
              <span role="alert">{locked ?? r.reason ?? 'This request can no longer be verified.'}</span>
            </Notice>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link to="/parent">Go to Family overview</Link>
              </Button>
              <Button variant="secondary" asChild>
                <Link to="/parent/children">My children</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            <p className="text-[13px] font-semibold text-ink" id="otp-label">
              {t.link.codeLabel}
            </p>
            <OtpInput
              value={code}
              onChange={setCode}
              invalid={!!error}
              label={t.link.codeLabel}
              idPrefix="link-otp"
              disabled={busy}
            />
            <div className="flex flex-wrap gap-x-4 text-[12.5px] text-muted" aria-live="polite">
              <span className={left <= 2 ? 'font-semibold text-error' : ''}>{t.link.attempts(left)}</span>
              <span>{expiresIn > 0 ? t.onboarding.expiresIn(mmss(expiresIn)) : t.onboarding.expired}</span>
            </div>
            {error && (
              <p role="alert" className="text-[13px] font-medium text-error">
                {error}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button size="lg" onClick={() => void verify()} disabled={busy || expiresIn === 0}>
                {busy ? 'Verifying…' : t.link.verifyLink}
              </Button>
              <Button variant="secondary" asChild>
                <Link to="/parent/link">
                  <ArrowLeft /> Back
                </Link>
              </Button>
              <Button
                variant="ghost"
                onClick={async () => {
                  await linkService.resend(r.id);
                  q.retry();
                  toast.success(t.onboarding.codeSent);
                }}
              >
                {t.onboarding.resend}
              </Button>
            </div>
            <Notice tone="warning">
              {t.link.demoCode(otpConfig.demoLinkCode)}. {t.link.lockedNote}
            </Notice>
          </div>
        )}
      </Card>
    </OnboardingLayout>
  );
}
