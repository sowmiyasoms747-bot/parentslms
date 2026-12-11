import { lazy, Suspense, type ComponentType } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PageSkeleton } from '@/components/common/States';
import { ParentLayout } from '@/layouts/ParentLayout';
import { LoginPage } from '@/modules/auth/LoginPage';
import { ChildGuard, RequireAuth, RequireVerified } from './guards';
import { MaintenancePage, NoAccessPage, NotFoundPage, SessionExpiredPage } from './SystemPages';

function load<T extends Record<string, ComponentType>>(factory: () => Promise<T>, name: keyof T) {
  const C = lazy(() => factory().then((m) => ({ default: m[name] as ComponentType })));
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <PageSkeleton />
        </div>
      }
    >
      <C />
    </Suspense>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/parent" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/parent/register" element={<Navigate to="/login?tab=create" replace />} />
      <Route
        path="/verify/:certificateId"
        element={load(() => import('@/modules/achievements/CertificateVerifyPage'), 'CertificateVerifyPage')}
      />
      <Route path="/session-expired" element={<SessionExpiredPage />} />
      <Route path="/maintenance" element={<MaintenancePage />} />
      <Route path="/no-access" element={<NoAccessPage />} />

      <Route element={<RequireAuth />}>
        <Route
          path="/parent/verify"
          element={load(() => import('@/modules/onboarding/VerifyContactPage'), 'VerifyContactPage')}
        />
        <Route element={<RequireVerified />}>
          <Route
            path="/parent/link"
            element={load(() => import('@/modules/link/LinkChildPage'), 'LinkChildPage')}
          />
          <Route
            path="/parent/link/:requestId/verify"
            element={load(() => import('@/modules/link/LinkVerifyPage'), 'LinkVerifyPage')}
          />
          <Route
            path="/parent/link/:requestId/pending"
            element={load(() => import('@/modules/link/LinkPendingPage'), 'LinkPendingPage')}
          />
          <Route
            path="/parent/link/:requestId/success"
            element={load(() => import('@/modules/link/LinkSuccessPage'), 'LinkSuccessPage')}
          />

          <Route path="/parent" element={<ParentLayout />}>
            <Route
              index
              element={load(() => import('@/modules/overview/FamilyOverviewPage'), 'FamilyOverviewPage')}
            />
            <Route path="c/:studentId" element={<ChildGuard />}>
              <Route
                index
                element={load(() => import('@/modules/dashboard/ChildDashboardPage'), 'ChildDashboardPage')}
              />
              <Route
                path="progress"
                element={load(
                  () => import('@/modules/progress/LearningProgressPage'),
                  'LearningProgressPage',
                )}
              />
              <Route
                path="progress/:subjectId/:chapterId"
                element={load(() => import('@/modules/progress/ChapterDetailPage'), 'ChapterDetailPage')}
              />
              <Route
                path="results"
                element={load(() => import('@/modules/results/ResultsPage'), 'ResultsPage')}
              />
              <Route
                path="results/:workId"
                element={load(() => import('@/modules/results/ResultDetailPage'), 'ResultDetailPage')}
              />
              <Route
                path="live"
                element={load(() => import('@/modules/live/LiveClassesPage'), 'LiveClassesPage')}
              />
              <Route
                path="achievements"
                element={load(() => import('@/modules/achievements/AchievementsPage'), 'AchievementsPage')}
              />
              <Route path="*" element={<NotFoundInShell />} />
            </Route>
            <Route
              path="notifications"
              element={load(() => import('@/modules/notifications/NotificationsPage'), 'NotificationsPage')}
            />
            <Route path="settings" element={<Navigate to="/parent/settings/profile" replace />} />
            <Route
              path="settings/:tab"
              element={load(() => import('@/modules/settings/SettingsPage'), 'SettingsPage')}
            />
            <Route
              path="children"
              element={load(() => import('@/modules/children/MyChildrenPage'), 'MyChildrenPage')}
            />
            <Route
              path="payments"
              element={load(() => import('@/modules/payments/PaymentsPage'), 'PaymentsPage')}
            />
            <Route path="*" element={<NotFoundInShell />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

function NotFoundInShell() {
  return <Navigate to="/404" replace />;
}
