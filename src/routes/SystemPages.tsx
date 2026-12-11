import { Clock, Compass, ShieldOff, Wrench } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/common/Brand';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useBreadcrumbs } from '@/layouts/ParentContext';
import { t } from '@/i18n/en';
import { useSession } from '@/store/session';

function SystemCard({
  icon,
  title,
  body,
  actions,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  actions: ReactNode;
}) {
  return (
    <Card className="mx-auto max-w-[480px] p-8 text-center">
      <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-info-bg text-primary [&_svg]:h-7 [&_svg]:w-7">
        {icon}
      </span>
      <h1 className="font-heading text-[22px] font-bold text-ink">{title}</h1>
      <p className="mt-2 text-sm text-muted">{body}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">{actions}</div>
    </Card>
  );
}

function Standalone({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="flex h-topbar items-center border-b border-line bg-surface px-6">
        <Logo subtitle="Parent portal" />
      </header>
      <main id="main" className="flex flex-1 items-center justify-center p-6">
        {children}
      </main>
    </div>
  );
}

function NoAccessCrumbs() {
  useBreadcrumbs([{ label: 'Home', to: '/parent' }, { label: t.states.noAccessTitle }]);
  return null;
}

export function NoAccessPage({ inShell }: { inShell?: boolean }) {
  const card = (
    <SystemCard
      icon={<ShieldOff />}
      title={t.states.noAccessTitle}
      body={t.states.noAccessBody}
      actions={
        <>
          <Button asChild>
            <Link to="/parent">Go to Family overview</Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link to="/parent/link">Link a child</Link>
          </Button>
        </>
      }
    />
  );
  return inShell ? (
    <div className="py-10">
      <NoAccessCrumbs />
      {card}
    </div>
  ) : (
    <Standalone>{card}</Standalone>
  );
}

export function NotFoundPage() {
  const token = useSession((s) => s.token);
  return (
    <Standalone>
      <SystemCard
        icon={<Compass />}
        title={t.states.notFoundTitle}
        body={t.states.notFoundBody}
        actions={
          <Button asChild>
            <Link to={token ? '/parent' : '/login'}>{token ? 'Go to Family overview' : 'Go to sign in'}</Link>
          </Button>
        }
      />
    </Standalone>
  );
}

export function SessionExpiredPage() {
  return (
    <Standalone>
      <SystemCard
        icon={<Clock />}
        title={t.states.expiredTitle}
        body={t.states.expiredBody}
        actions={
          <Button asChild>
            <Link to="/login">Sign in again</Link>
          </Button>
        }
      />
    </Standalone>
  );
}

export function MaintenancePage() {
  return (
    <Standalone>
      <SystemCard
        icon={<Wrench />}
        title={t.states.maintenanceTitle}
        body={t.states.maintenanceBody}
        actions={
          <Button variant="secondary" onClick={() => window.location.reload()}>
            Try again
          </Button>
        }
      />
    </Standalone>
  );
}
