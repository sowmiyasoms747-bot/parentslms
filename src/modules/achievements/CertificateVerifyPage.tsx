import { BadgeCheck, ShieldX } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { Logo } from '@/components/common/Brand';
import { ErrorState, Skeleton } from '@/components/common/States';
import { StatusChip } from '@/components/common/StatusChip';
import { Card } from '@/components/ui/card';
import { useApi } from '@/hooks/useApi';
import { achievementsService } from './service';

/** Public page (no login). Shows the first name only. */
export function CertificateVerifyPage() {
  const { certificateId = '' } = useParams();
  const q = useApi(() => achievementsService.verifyCertificate(certificateId), ['cert', certificateId]);
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="flex h-topbar items-center border-b border-line bg-surface px-6">
        <Logo subtitle="Certificate verification" />
      </header>
      <main id="main" className="flex flex-1 items-start justify-center p-6 sm:items-center">
        <Card className="w-full max-w-[480px] p-8 text-center">
          {q.error ? (
            q.error.status === 404 ? (
              <>
                <ShieldX aria-hidden className="mx-auto h-12 w-12 text-error" />
                <h1 className="mt-3 font-heading text-[22px] font-bold">Certificate not found</h1>
                <p className="mt-1 text-sm text-muted">
                  No certificate has the ID {certificateId}. Check the ID or scan the QR code again.
                </p>
              </>
            ) : (
              <ErrorState error={q.error} onRetry={q.retry} />
            )
          ) : !q.data ? (
            <div role="status" aria-label="Loading" className="space-y-3">
              <Skeleton className="mx-auto h-12 w-12 rounded-full" />
              <Skeleton className="mx-auto h-6 w-48" />
              <Skeleton className="mx-auto h-4 w-64" />
            </div>
          ) : (
            <>
              {q.data.status === 'valid' ? (
                <BadgeCheck aria-hidden className="mx-auto h-12 w-12 text-success" />
              ) : (
                <ShieldX aria-hidden className="mx-auto h-12 w-12 text-error" />
              )}
              <h1 className="mt-3 font-heading text-[22px] font-bold">
                {q.data.status === 'valid' ? 'This certificate is valid' : 'This certificate was revoked'}
              </h1>
              <div className="mt-2 flex justify-center">
                <StatusChip tone={q.data.status === 'valid' ? 'success' : 'error'}>
                  {q.data.status === 'valid' ? 'Valid' : 'Revoked'}
                </StatusChip>
              </div>
              <dl className="mt-6 space-y-3 text-left text-sm">
                {[
                  ['Awarded to', q.data.firstName],
                  ['Course', q.data.course],
                  ['Issued', q.data.issuedOn],
                  ['Certificate ID', q.data.id],
                  ['Issued by', q.data.issuer],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-line pb-2 last:border-0">
                    <dt className="text-muted">{k}</dt>
                    <dd className="font-semibold text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-5 text-[12px] text-muted">
                For privacy, only the learner’s first name is shown. Demo data.
              </p>
            </>
          )}
        </Card>
      </main>
    </div>
  );
}
