import { useEffect, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { PageSkeleton } from '@/components/common/States';
import { useParent } from '@/layouts/ParentContext';
import { onboardingService } from '@/modules/onboarding/service';
import { setUnauthorizedHandler } from '@/services/http';
import { useSession } from '@/store/session';
import { NoAccessPage } from './SystemPages';

/** Any 401 from the API (e.g. after "Reset demo data") ends the session. */
export function SessionWatcher({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const signOut = useSession((s) => s.signOut);
  useEffect(() => {
    setUnauthorizedHandler(() => {
      signOut();
      navigate('/session-expired', { replace: true });
    });
  }, [navigate, signOut]);
  return <>{children}</>;
}

export function RequireAuth() {
  const token = useSession((s) => s.token);
  const location = useLocation();
  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

/** Portal pages need both contacts verified. Refreshes the profile from the API. */
export function RequireVerified() {
  const parent = useSession((s) => s.parent);
  const setParent = useSession((s) => s.setParent);
  useEffect(() => {
    onboardingService
      .me()
      .then((r) => setParent(r.parent))
      .catch(() => undefined);
  }, [setParent]);
  if (parent && (!parent.emailVerified || !parent.mobileVerified))
    return <Navigate to="/parent/verify" replace />;
  return <Outlet />;
}

/** Child-scoped routes render only for linked children. Anything else shows No access, never data. */
export function ChildGuard() {
  const { studentId } = useParams();
  const { children, childrenLoaded } = useParent();
  if (!childrenLoaded) return <PageSkeleton />;
  if (!children.some((c) => c.id === studentId)) return <NoAccessPage inShell />;
  return <Outlet />;
}
