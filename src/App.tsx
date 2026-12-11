import { MotionConfig } from 'motion/react';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppRoutes } from './routes';
import { SessionWatcher } from './routes/guards';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <SessionWatcher>
          <AppRoutes />
        </SessionWatcher>
      </BrowserRouter>
      <Toaster
        position="top-right"
        richColors
        closeButton
        toastOptions={{ style: { fontFamily: 'Inter, sans-serif' } }}
      />
    </MotionConfig>
  );
}
