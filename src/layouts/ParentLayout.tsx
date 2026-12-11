import { Award, ClipboardCheck, Home, Mail, TrendingUp, Video, X } from 'lucide-react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { Notice } from '@/components/common/Notice';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useIsPhone, useIsTablet } from '@/hooks/useMediaQuery';
import { t } from '@/i18n/en';
import { authService } from '@/modules/auth/service';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import { cn } from '@/utils/cn';
import { ChildSwitcher } from './ChildSwitcher';
import { Header } from './Header';
import { ParentProvider, useParent } from './ParentContext';
import { Sidebar } from './Sidebar';

export function useLogout() {
  const signOut = useSession((s) => s.signOut);
  const navigate = useNavigate();
  return async () => {
    await authService.logout().catch(() => undefined);
    signOut();
    navigate('/login', { replace: true });
  };
}

function HelpDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { children } = useParent();
  const schools = Array.from(new Map(children.map((c) => [c.schoolId, c])).values());
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={t.nav.help}
        description="Questions about a child's records, links or results go to the school office."
      >
        <ul className="space-y-3">
          {schools.length === 0 && (
            <li className="text-sm text-muted">Link a child to see their school contact.</li>
          )}
          {schools.map((c) => (
            <li key={c.schoolId} className="rounded-control border border-line p-3">
              <p className="font-semibold text-ink">{c.schoolName}</p>
              <p className="text-[12.5px] text-muted">{c.schoolId}</p>
              <a
                href={`mailto:${c.schoolContactEmail}`}
                className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
              >
                <Mail aria-hidden className="h-4 w-4" /> {c.schoolContactEmail}
              </a>
            </li>
          ))}
        </ul>
        <Notice tone="neutral" className="mt-4">
          {t.notices.noMessaging} For help with the app itself, write to support@als.demo (demo address).
        </Notice>
      </DialogContent>
    </Dialog>
  );
}

function MobileTabBar() {
  const { currentChild } = useParent();
  const c = currentChild ? `/parent/c/${currentChild.id}` : null;
  const items = [
    { label: t.tabbar.home, icon: Home, to: '/parent', end: true },
    { label: t.tabbar.progress, icon: TrendingUp, to: c && `${c}/progress` },
    { label: t.tabbar.results, icon: ClipboardCheck, to: c && `${c}/results` },
    { label: t.tabbar.live, icon: Video, to: c && `${c}/live` },
    { label: t.tabbar.awards, icon: Award, to: c && `${c}/achievements` },
  ];
  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid grid-cols-5">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <li key={it.label}>
              {it.to ? (
                <NavLink
                  to={it.to}
                  end={it.end}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold',
                      isActive ? 'text-primary' : 'text-muted',
                    )
                  }
                >
                  <Icon aria-hidden className="h-5 w-5" />
                  {it.label}
                </NavLink>
              ) : (
                <span
                  aria-disabled="true"
                  title={t.nav.linkFirst}
                  className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted/40"
                >
                  <Icon aria-hidden className="h-5 w-5" />
                  {it.label}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Shell() {
  const isPhone = useIsPhone();
  const isTablet = useIsTablet();
  const collapsedPref = useUi((s) => s.sidebarCollapsed);
  const toggle = useUi((s) => s.toggleSidebar);
  const [drawer, setDrawer] = useState(false);
  const [help, setHelp] = useState(false);
  const logout = useLogout();
  const location = useLocation();
  const { crumbs } = useParent();

  useEffect(() => setDrawer(false), [location.pathname]);

  const collapsed = isTablet ? true : collapsedPref;

  return (
    <div className="flex h-dvh overflow-hidden bg-bg">
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-primary px-3 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      {!isPhone && (
        <Sidebar
          collapsed={collapsed}
          onToggle={toggle}
          canToggle={!isTablet}
          onLogout={logout}
          onHelp={() => setHelp(true)}
        />
      )}
      {isPhone && (
        <DialogPrimitive.Root open={drawer} onOpenChange={setDrawer}>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-ink/45 data-[state=open]:animate-fade-in" />
            <DialogPrimitive.Content className="fixed inset-y-0 left-0 z-50 focus:outline-none data-[state=open]:animate-drawer-in">
              <DialogPrimitive.Title className="sr-only">Menu</DialogPrimitive.Title>
              <DialogPrimitive.Description className="sr-only">Main navigation</DialogPrimitive.Description>
              <Sidebar
                collapsed={false}
                mobile
                canToggle={false}
                onNavigate={() => setDrawer(false)}
                onLogout={logout}
                onHelp={() => {
                  setDrawer(false);
                  setHelp(true);
                }}
              />
              <DialogPrimitive.Close
                aria-label={t.nav.closeMenu}
                className="absolute right-3 top-4 rounded-[8px] p-1.5 text-white/80 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="h-5 w-5" />
              </DialogPrimitive.Close>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <Header isPhone={isPhone} onMenu={() => setDrawer(true)} onLogout={logout} />
        <main
          id="main"
          tabIndex={-1}
          className={cn('flex-1 overflow-y-auto focus:outline-none', isPhone && 'pb-20')}
        >
          <div className="mx-auto w-full max-w-content px-4 py-5 sm:px-6 sm:py-7">
            {isPhone && (
              <div className="mb-4 space-y-3">
                <ChildSwitcher variant="page" />
                {crumbs.length > 1 && <Breadcrumbs items={crumbs} />}
              </div>
            )}
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Outlet />
            </motion.div>
          </div>
        </main>
      </div>
      {isPhone && <MobileTabBar />}
      <HelpDialog open={help} onOpenChange={setHelp} />
    </div>
  );
}

export function ParentLayout() {
  return (
    <ParentProvider>
      <Shell />
    </ParentProvider>
  );
}
