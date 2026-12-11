import {
  Bell,
  ClipboardCheck,
  CreditCard,
  Home,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  TrendingUp,
  Trophy,
  Users,
  Video,
} from 'lucide-react';
import { motion } from 'motion/react';
import { NavLink } from 'react-router-dom';
import { Logo, LogoMark } from '@/components/common/Brand';
import { t } from '@/i18n/en';
import { cn } from '@/utils/cn';
import { ChildSwitcher } from './ChildSwitcher';
import { useParent } from './ParentContext';

interface NavItem {
  label: string;
  icon: typeof Home;
  to: string | null;
  end?: boolean;
  badge?: number;
  chip?: string;
}

export function useNavItems(): NavItem[] {
  const { currentChild, unread } = useParent();
  const c = currentChild ? `/parent/c/${currentChild.id}` : null;
  return [
    { label: t.nav.overview, icon: Home, to: '/parent', end: true },
    { label: t.nav.dashboard, icon: LayoutDashboard, to: c, end: true },
    { label: t.nav.progress, icon: TrendingUp, to: c && `${c}/progress` },
    { label: t.nav.results, icon: ClipboardCheck, to: c && `${c}/results` },
    { label: t.nav.live, icon: Video, to: c && `${c}/live` },
    { label: t.nav.achievements, icon: Trophy, to: c && `${c}/achievements` },
    { label: t.nav.notifications, icon: Bell, to: '/parent/notifications', badge: unread },
    { label: t.nav.children, icon: Users, to: '/parent/children' },
    { label: t.nav.payments, icon: CreditCard, to: '/parent/payments', chip: t.nav.later },
    { label: t.nav.settings, icon: Settings, to: '/parent/settings' },
  ];
}

function Item({
  item,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const base =
    'group relative flex items-center gap-3 rounded-control px-3 py-2.5 text-[14px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white coarse:min-h-[44px]';
  const content = (
    <>
      <Icon aria-hidden className="h-[18px] w-[18px] shrink-0" />
      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
      {!collapsed && item.badge ? (
        <span
          className="rounded-full bg-accent px-1.5 text-[11px] font-bold text-navy"
          aria-label={`${item.badge} unread`}
        >
          {item.badge}
        </span>
      ) : null}
      {collapsed && item.badge ? (
        <span
          className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-accent"
          aria-label={`${item.badge} unread`}
        />
      ) : null}
      {!collapsed && item.chip && (
        <span className="rounded-full bg-white/15 px-1.5 py-px text-[10.5px] font-semibold text-white/80">
          {item.chip}
        </span>
      )}
    </>
  );
  if (!item.to) {
    return (
      <span
        aria-disabled="true"
        title={t.nav.linkFirst}
        className={cn(base, 'cursor-not-allowed text-white/35', collapsed && 'justify-center px-0')}
      >
        {content}
        <span className="sr-only"> ({t.nav.linkFirst})</span>
      </span>
    );
  }
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      aria-label={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          base,
          collapsed && 'justify-center px-0',
          isActive ? 'bg-white text-navy shadow-sm' : 'text-white/80 hover:bg-white/10 hover:text-white',
        )
      }
    >
      {content}
    </NavLink>
  );
}

export function Sidebar({
  collapsed,
  onToggle,
  onNavigate,
  onLogout,
  onHelp,
  canToggle = true,
  mobile = false,
}: {
  collapsed: boolean;
  onToggle?: () => void;
  onNavigate?: () => void;
  onLogout: () => void;
  onHelp: () => void;
  canToggle?: boolean;
  mobile?: boolean;
}) {
  const items = useNavItems();
  return (
    <motion.aside
      aria-label="Main navigation"
      initial={false}
      animate={{ width: mobile ? 280 : collapsed ? 68 : 248 }}
      transition={{ duration: 0.25, ease: 'easeInOut' }}
      className="flex h-full shrink-0 flex-col overflow-hidden bg-navy text-white"
    >
      <div
        className={cn('flex h-topbar shrink-0 items-center gap-2 px-4', collapsed && 'justify-center px-0')}
      >
        {collapsed ? <LogoMark /> : <Logo dark subtitle={t.app.portal} />}
        {!collapsed && canToggle && onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-label={t.nav.collapse}
            className="ml-auto rounded-[8px] p-1.5 text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>
      {collapsed && canToggle && onToggle && (
        <button
          type="button"
          onClick={onToggle}
          aria-label={t.nav.expand}
          className="mx-auto mb-2 rounded-[8px] p-1.5 text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <PanelLeftOpen className="h-4 w-4" />
        </button>
      )}
      <div className={cn('px-3 pb-3', collapsed && 'px-2')}>
        <ChildSwitcher variant={collapsed ? 'compact' : 'sidebar'} onNavigate={onNavigate} />
      </div>
      <nav className={cn('flex-1 space-y-0.5 overflow-y-auto px-3 pb-3', collapsed && 'px-2')}>
        {items.map((it) => (
          <Item key={it.label} item={it} collapsed={collapsed} onNavigate={onNavigate} />
        ))}
      </nav>
      <div className={cn('space-y-0.5 border-t border-white/10 px-3 py-3', collapsed && 'px-2')}>
        <button
          type="button"
          onClick={onHelp}
          aria-label={collapsed ? t.nav.help : undefined}
          title={collapsed ? t.nav.help : undefined}
          className={cn(
            'flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-[14px] font-medium text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
            collapsed && 'justify-center px-0',
          )}
        >
          <LifeBuoy aria-hidden className="h-[18px] w-[18px]" />
          {!collapsed && t.nav.help}
        </button>
        <button
          type="button"
          onClick={onLogout}
          aria-label={collapsed ? t.nav.logout : undefined}
          title={collapsed ? t.nav.logout : undefined}
          className={cn(
            'flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-[14px] font-medium text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
            collapsed && 'justify-center px-0',
          )}
        >
          <LogOut aria-hidden className="h-[18px] w-[18px]" />
          {!collapsed && t.nav.logout}
        </button>
      </div>
    </motion.aside>
  );
}
