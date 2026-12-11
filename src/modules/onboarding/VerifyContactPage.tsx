import { CheckCircle2, Mail, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Notice } from '@/components/common/Notice';
import { StatusChip } from '@/components/common/StatusChip';
import { OtpInput } from '@/components/forms/OtpInput';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useCountdown } from '@/hooks/useCountdown';
import { t } from '@/i18n/en';
import { OnboardingLayout } from '@/layouts/OnboardingLayout';
import { ApiError } from '@/services/http';
import { useSession } from '@/store/session';
import { maskEmail, maskMobile, mmss } from '@/utils/format';
import { onboardingService } from './service';

function MobileVerify({ onVerified }: { onVerified: () => void }) {
  const parent = useSession((s) => s.parent)!;
  const setParent = useSession((s) => s.setParent);
  const [otp, setOtp] = useState<{ expiresAt: number; resendAt: number } | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const expiresIn = useCountdown(otp?.expiresAt);
  const resendIn = useCountdown(otp?.resendAt);

  const send = async () => {
    setError(null);
    setBusy(true);
    try {
      setOtp(await onboardingService.sendMobileOtp());
      setCode('');
      toast.success(t.onboarding.codeSent);
    } catch (e) {
      if (e instanceof ApiError && e.data.resendAt) {
        setOtp((o) => ({
          expiresAt: o?.expiresAt ?? Date.now() + 600000,
          resendAt: Number(e.data.resendAt),
        }));
      }
      setError(e instanceof ApiError ? e.message : 'Could not send the code.');
    } finally {
      setBusy(false);
    }
  };

  const verify = async (value = code) => {
    if (value.length !== 6) {
      setError('Enter all 6 digits.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await onboardingService.verifyMobile(value);
      setParent(r.parent);
      toast.success('Mobile verified');
      onVerified();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not verify the code.');
    } finally {
      setBusy(false);
    }
  };

  if (!otp)
    return (
      <div className="mt-3">
        <Button onClick={send} disabled={busy}>
          {busy ? 'Sending…' : t.onboarding.sendCode}
        </Button>
      </div>
    );

  return (
    <div className="mt-4 space-y-3">
      <p className="text-[13px] text-success">
        {t.onboarding.codeSent} to {maskMobile(parent.mobile)}.
      </p>
      <OtpInput
        value={code}
        onChange={setCode}
        invalid={!!error}
        label="6-digit code sent to your mobile"
        onComplete={(v) => void verify(v)}
      />
      <p className="text-[12.5px] text-muted" aria-live="polite">
        {expiresIn > 0 ? t.onboarding.expiresIn(mmss(expiresIn)) : t.onboarding.expired}
      </p>
      {error && (
        <p role="alert" className="text-[13px] font-medium text-error">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => void verify()} disabled={busy || expiresIn === 0}>
          {busy ? 'Verifying…' : t.onboarding.verify}
        </Button>
        <Button variant="ghost" onClick={send} disabled={busy || resendIn > 0}>
          {resendIn > 0 ? t.onboarding.resendIn(mmss(resendIn)) : t.onboarding.resend}
        </Button>
      </div>
      <Notice tone="warning">{t.onboarding.demoAnyCode}</Notice>
    </div>
  );
}

export function VerifyContactPage() {
  const parent = useSession((s) => s.parent);
  const setParent = useSession((s) => s.setParent);
  const navigate = useNavigate();
  const [next, setNext] = useState('/parent/link');
  const [emailBusy, setEmailBusy] = useState(false);

  useEffect(() => {
    onboardingService
      .me()
      .then((r) => {
        setParent(r.parent);
        setNext(r.next === '/parent/verify' ? '/parent/link' : r.next);
      })
      .catch(() => undefined);
  }, [setParent]);

  if (!parent) return null;
  const both = parent.emailVerified && parent.mobileVerified;

  return (
    <OnboardingLayout step={1}>
      <Card className="p-6">
        <h1 className="font-heading text-[24px] font-bold text-ink">{t.onboarding.verifyTitle}</h1>
        <p className="mt-1 text-sm text-muted">{t.onboarding.verifySub}</p>

        <section aria-labelledby="email-h" className="mt-6 rounded-card border border-line p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="email-h" className="flex items-center gap-2 font-heading text-[15px] font-semibold">
              <Mail aria-hidden className="h-4 w-4 text-muted" /> {t.onboarding.emailCard}
            </h2>
            {parent.emailVerified ? (
              <StatusChip tone="success" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                {t.onboarding.verified}
              </StatusChip>
            ) : (
              <StatusChip tone="warning">Not verified</StatusChip>
            )}
          </div>
          <p className="mt-1 text-sm text-ink">{maskEmail(parent.email)}</p>
          {!parent.emailVerified && (
            <div className="mt-3 space-y-2">
              <p className="text-[13px] text-muted">{t.onboarding.emailSent}</p>
              <Button
                variant="secondary"
                disabled={emailBusy}
                onClick={async () => {
                  setEmailBusy(true);
                  try {
                    const r = await onboardingService.verifyEmail();
                    setParent(r.parent);
                    toast.success('Email verified (simulated link)');
                  } finally {
                    setEmailBusy(false);
                  }
                }}
              >
                {emailBusy ? 'Opening…' : t.onboarding.openLink}
              </Button>
            </div>
          )}
        </section>

        <section aria-labelledby="mobile-h" className="mt-4 rounded-card border border-line p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="mobile-h" className="flex items-center gap-2 font-heading text-[15px] font-semibold">
              <Smartphone aria-hidden className="h-4 w-4 text-muted" /> {t.onboarding.mobileCard}
            </h2>
            {parent.mobileVerified ? (
              <StatusChip tone="success" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                {t.onboarding.verified}
              </StatusChip>
            ) : (
              <StatusChip tone="warning">Not verified</StatusChip>
            )}
          </div>
          <p className="mt-1 text-sm text-ink">{maskMobile(parent.mobile)}</p>
          {!parent.mobileVerified && <MobileVerify onVerified={() => undefined} />}
        </section>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button size="lg" disabled={!both} onClick={() => navigate(next)}>
            {t.onboarding.continue}
          </Button>
          {!both && <p className="text-[13px] text-muted">{t.onboarding.bothNeeded}</p>}
        </div>
      </Card>
    </OnboardingLayout>
  );
}
