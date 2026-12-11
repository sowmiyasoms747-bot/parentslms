import { ArrowLeft, Check, LogOut, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '@/components/common/Avatar';
import { Logo } from '@/components/common/Brand';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { t } from '@/i18n/en';
import { useSession } from '@/store/session';
import { cn } from '@/utils/cn';
import { DemoBadge } from './Header';
import { useLogout } from './ParentLayout';

/** Stepper: Create account → Verify contact → Link a child → Done. `step` is 0-based. */
export function Stepper({ step }: { step: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-2" aria-label="Sign-up progress">
      {t.onboarding.steps.map((label, i) => {
        const state = i < step ? 'done' : i === step ? 'current' : 'todo';
        return (
          <li
            key={label}
            className="flex items-center gap-2"
            aria-current={state === 'current' ? 'step' : undefined}
          >
            {i > 0 && (
              <span aria-hidden className={cn('h-px w-6 sm:w-10', i <= step ? 'bg-success' : 'bg-line')} />
            )}
            <span
              className={cn(
                'flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold',
                state === 'done' && 'bg-success text-white',
                state === 'current' && 'bg-primary text-white',
                state === 'todo' && 'bg-neutral-bg text-neutral',
              )}
            >
              {state === 'done' ? <Check aria-hidden className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
            </span>
            <span className={cn('text-[13px] font-semibold', state === 'todo' ? 'text-muted' : 'text-ink')}>
              {label}
              {state === 'done' && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function SafetyCard() {
  return (
    <Card className="p-5">
      <h2 className="flex items-center gap-2 font-heading text-[16px] font-semibold text-ink">
        <ShieldCheck aria-hidden className="h-5 w-5 text-success" /> {t.onboarding.safetyTitle}
      </h2>
      <ul className="mt-3 space-y-2.5">
        {t.onboarding.safety.map((s) => (
          <li key={s} className="flex gap-2 text-[13px] leading-5 text-muted">
            <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-success" />
            {s}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function OnboardingLayout({
  step,
  children,
  aside = <SafetyCard />,
  backToPortal,
}: {
  step: number;
  children: ReactNode;
  aside?: ReactNode;
  backToPortal?: boolean;
}) {
  const parent = useSession((s) => s.parent);
  const logout = useLogout();
  return (
    <div className="min-h-dvh bg-bg">
      <header className="flex h-topbar items-center gap-3 border-b border-line bg-surface px-4 sm:px-6">
        <Logo subtitle={t.app.portal} />
        <div className="ml-auto flex items-center gap-2">
          <DemoBadge />
          {parent && (
            <>
              <span className="hidden items-center gap-2 sm:flex">
                <Avatar name={parent.fullName} color="#DB2777" size={30} src={parent.photoUrl} />
                <span className="text-[13px] font-semibold text-ink">{parent.fullName}</span>
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={logout}
                aria-label={t.nav.logout}
                title={t.nav.logout}
              >
                <LogOut />
              </Button>
            </>
          )}
        </div>
      </header>
      <main id="main" className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Stepper step={step} />
          {backToPortal && (
            <Button variant="link" asChild>
              <Link to="/parent">
                <ArrowLeft /> {t.link.backToPortal}
              </Link>
            </Button>
          )}
        </div>
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"
        >
          <div className="min-w-0">{children}</div>
          {aside && <aside className="min-w-0">{aside}</aside>}
        </motion.div>
      </main>
    </div>
  );
}
