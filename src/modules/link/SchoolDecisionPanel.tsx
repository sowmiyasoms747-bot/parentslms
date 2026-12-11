import { FlaskConical } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { t } from '@/i18n/en';
import { ApiError } from '@/services/http';
import { invalidate } from '@/store/ui';
import type { LinkRequest } from '@/types';
import { linkService } from './service';

/** Demo only: stands in for the School Admin's parent-links queue. */
export function SchoolDecisionPanel({
  request,
  onDecided,
}: {
  request: LinkRequest;
  onDecided?: (r: LinkRequest) => void;
}) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('Guardian details do not match our records');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const decide = async (decision: 'approve' | 'reject') => {
    setBusy(true);
    setError(null);
    try {
      const r = await linkService.simulateDecision(
        request.id,
        decision,
        decision === 'reject' ? reason : undefined,
      );
      invalidate();
      toast.success(
        decision === 'approve'
          ? `School approved ${request.id} (simulated)`
          : `School rejected ${request.id} (simulated)`,
      );
      onDecided?.(r);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not simulate the decision.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-card border border-dashed border-accent/60 bg-[#FFFAF0] p-4">
      <p className="flex items-center gap-2 text-[13px] font-semibold text-warning">
        <FlaskConical aria-hidden className="h-4 w-4" /> {t.demo.panel}: {t.demo.schoolDecision}
      </p>
      <p className="mt-1 text-[12.5px] text-muted">{t.demo.note}</p>
      {rejecting ? (
        <div className="mt-3 space-y-2">
          <Label htmlFor={`reason-${request.id}`}>{t.demo.reason}</Label>
          <Input id={`reason-${request.id}`} value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="destructive"
              disabled={busy || reason.trim().length < 3}
              onClick={() => decide('reject')}
            >
              Confirm rejection
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setRejecting(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex gap-2">
          <Button size="sm" disabled={busy} onClick={() => decide('approve')}>
            {t.demo.approve}
          </Button>
          <Button size="sm" variant="destructive-outline" disabled={busy} onClick={() => setRejecting(true)}>
            {t.demo.reject}
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-[12.5px] font-medium text-error">
          {error}
        </p>
      )}
    </div>
  );
}
