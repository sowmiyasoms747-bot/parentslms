import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useMatch } from 'react-router-dom';
import type { Crumb } from '@/components/common/Breadcrumbs';
import { useApi } from '@/hooks/useApi';
import { childrenService } from '@/modules/children/service';
import { linkService } from '@/modules/link/service';
import { notificationsService } from '@/modules/notifications/service';
import { useUi } from '@/store/ui';
import type { AppNotification, LinkedChild, LinkRequest } from '@/types';

interface ParentCtx {
  children: LinkedChild[];
  childrenLoaded: boolean;
  requests: LinkRequest[];
  pendingRequests: LinkRequest[];
  notifications: AppNotification[];
  unread: number;
  /** Child in the URL, else the last one viewed, else the first linked child. */
  currentChild: LinkedChild | undefined;
  routeStudentId: string | undefined;
  crumbs: Crumb[];
  setCrumbs: (c: Crumb[]) => void;
}

const Ctx = createContext<ParentCtx | null>(null);

export function ParentProvider({ children: node }: { children: ReactNode }) {
  const kids = useApi(() => childrenService.list(), ['children']);
  const reqs = useApi(() => linkService.list(), ['requests']);
  const notes = useApi(() => notificationsService.listForShell(), ['notifications-shell']);
  const match = useMatch('/parent/c/:studentId/*');
  const routeStudentId = match?.params.studentId;
  const lastStudentId = useUi((s) => s.lastStudentId);
  const setLast = useUi((s) => s.setLastStudent);
  const [crumbs, setCrumbs] = useState<Crumb[]>([]);

  const list = useMemo(() => kids.data ?? [], [kids.data]);
  const currentChild =
    list.find((c) => c.id === routeStudentId) ?? list.find((c) => c.id === lastStudentId) ?? list[0];

  useEffect(() => {
    if (routeStudentId && list.some((c) => c.id === routeStudentId) && routeStudentId !== lastStudentId) {
      setLast(routeStudentId);
    }
  }, [routeStudentId, list, lastStudentId, setLast]);

  const value: ParentCtx = {
    children: list,
    childrenLoaded: kids.data !== undefined,
    requests: reqs.data ?? [],
    pendingRequests: (reqs.data ?? []).filter((r) => r.status === 'pending' || r.status === 'verifying'),
    notifications: notes.data ?? [],
    unread: (notes.data ?? []).filter((n) => !n.read).length,
    currentChild,
    routeStudentId,
    crumbs,
    setCrumbs,
  };
  return <Ctx.Provider value={value}>{node}</Ctx.Provider>;
}

export function useParent() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useParent must be used inside ParentProvider');
  return v;
}

/** Pages declare their breadcrumbs; the header renders them. */
export function useBreadcrumbs(items: Crumb[]) {
  const { setCrumbs } = useParent();
  const key = JSON.stringify(items);
  useEffect(() => {
    setCrumbs(JSON.parse(key) as Crumb[]);
  }, [key, setCrumbs]);
}

/** Path of the same section for another child. Detail pages fall back to their section list. */
export function switchChildPath(pathname: string, search: string, studentId: string): string {
  const m = /^\/parent\/c\/[^/]+(\/(progress|results|live|achievements))?(\/.*)?$/.exec(pathname);
  if (m) {
    const section = m[1] ?? '';
    return `/parent/c/${studentId}${section}${m[3] ? '' : search}`;
  }
  return `/parent/c/${studentId}`;
}

/** The child in the URL. Only used under ChildGuard, so it always exists. */
export function useRouteChild() {
  const { children, routeStudentId } = useParent();
  const child = children.find((c) => c.id === routeStudentId);
  if (!child) throw new Error('useRouteChild used outside ChildGuard');
  return child;
}
