import type { ColumnDef } from '@tanstack/react-table';
import { ChevronDown, FlaskConical, Link2Off, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Avatar } from '@/components/common/Avatar';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Notice } from '@/components/common/Notice';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, PageSkeleton, ErrorState } from '@/components/common/States';
import { StatusChip, type Tone } from '@/components/common/StatusChip';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Select, Label } from '@/components/ui/input';
import { useApi } from '@/hooks/useApi';
import { t } from '@/i18n/en';
import { useBreadcrumbs, useParent } from '@/layouts/ParentContext';
import { SchoolDecisionPanel } from '@/modules/link/SchoolDecisionPanel';
import { linkService } from '@/modules/link/service';
import { ApiError } from '@/services/http';
import { invalidate } from '@/store/ui';
import type { LinkedChild, LinkRequest, LinkStatus } from '@/types';
import { childrenService } from './service';

const REQ_TONE: Record<LinkStatus, Tone> = {
  verifying: 'info',
  verified: 'success',
  pending: 'warning',
  approved: 'success',
  rejected: 'error',
  expired: 'neutral',
  cancelled: 'neutral',
  removed: 'neutral',
};

const METHOD_LABEL = {
  guardian_match: 'Guardian contact match',
  school_approval: 'School approval',
} as const;

function ChildLinkCard({ child, onRemove }: { child: LinkedChild; onRemove: () => void }) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start gap-3">
        <Avatar name={child.fullName} color={child.avatarColor} size={44} />
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-card font-semibold text-ink">{child.fullName}</h2>
          <p className="text-[13px] text-muted">
            {child.classLabel} · {child.schoolName}
          </p>
        </div>
        <StatusChip tone="success">{child.method === 'guardian_match' ? 'Verified' : 'Approved'}</StatusChip>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        {[
          ['Student ID', child.id],
          ['Interface band', child.band],
          ['Linked on', child.linkedAt],
          ['Method', METHOD_LABEL[child.method]],
          ['Relationship', child.relationship],
          ['School contact', child.schoolContactEmail],
        ].map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="text-[12px] text-muted">{k}</dt>
            <dd className="truncate font-semibold text-ink" title={v}>
              {v}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button asChild>
          <Link to={`/parent/c/${child.id}`}>{t.link.openDashboard}</Link>
        </Button>
        <Button variant="destructive-outline" onClick={onRemove}>
          <Link2Off /> Remove link
        </Button>
      </div>
    </Card>
  );
}

export function MyChildrenPage() {
  useBreadcrumbs([{ label: 'Home', to: '/parent' }, { label: t.nav.children }]);
  const { children, childrenLoaded, requests } = useParent();
  const reqs = useApi(() => linkService.list(), ['requests-page']);
  const audit = useApi(() => childrenService.audit(), ['audit']);
  const [removing, setRemoving] = useState<LinkedChild | null>(null);
  const [cancelling, setCancelling] = useState<LinkRequest | null>(null);
  const [deciding, setDeciding] = useState<string | null>(null);
  const [revokeId, setRevokeId] = useState('');
  const [auditOpen, setAuditOpen] = useState(false);

  const columns = useMemo<ColumnDef<LinkRequest, unknown>[]>(
    () => [
      {
        id: 'id',
        header: 'Request',
        accessorKey: 'id',
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-ink">{row.original.id}</p>
            <p className="text-[12px] text-muted">{row.original.createdAt}</p>
          </div>
        ),
      },
      { id: 'school', header: 'School', accessorKey: 'schoolName' },
      { id: 'student', header: 'Student ID', accessorKey: 'studentId' },
      {
        id: 'method',
        header: 'Method',
        accessorFn: (r) => (r.method ? METHOD_LABEL[r.method] : '—'),
      },
      {
        id: 'status',
        header: 'Status',
        accessorKey: 'status',
        cell: ({ row }) => (
          <div>
            <StatusChip tone={REQ_TONE[row.original.status]}>{t.status[row.original.status]}</StatusChip>
            {row.original.reason && (
              <p className="mt-1 max-w-[220px] text-[12px] text-muted">{row.original.reason}</p>
            )}
          </div>
        ),
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        enableSorting: false,
        cell: ({ row }) => {
          const r = row.original;
          if (r.status === 'verifying')
            return (
              <Button size="sm" variant="secondary" asChild>
                <Link to={`/parent/link/${r.id}/verify`}>Enter code</Link>
              </Button>
            );
          if (r.status === 'pending')
            return (
              <div className="flex flex-wrap gap-1.5">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setDeciding((d) => (d === r.id ? null : r.id))}
                >
                  <FlaskConical /> Simulate
                </Button>
                <Button size="sm" variant="destructive-outline" onClick={() => setCancelling(r)}>
                  Cancel
                </Button>
              </div>
            );
          return null;
        },
      },
    ],
    [],
  );

  if (!childrenLoaded) return <PageSkeleton kpis={0} />;
  const reqList = reqs.data ?? requests;
  const decidingReq = reqList.find((r) => r.id === deciding && r.status === 'pending');

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.nav.children}
        subtitle="Children linked to your account, and your link requests."
        actions={
          <Button asChild>
            <Link to="/parent/link">
              <UserPlus /> {t.link.linkAnother}
            </Link>
          </Button>
        }
      />
      {children.length === 0 ? (
        <Card>
          <EmptyState
            title="No children linked"
            body="Link a child with the School ID and Student ID your school gave you."
            action={
              <Button asChild>
                <Link to="/parent/link">Link a child</Link>
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {children.map((c) => (
            <ChildLinkCard key={c.id} child={c} onRemove={() => setRemoving(c)} />
          ))}
        </div>
      )}

      <Card>
        <CardHeader
          title="Link requests"
          subtitle="A pending request can be cancelled. Expired requests can be sent again."
        />
        <div className="mt-3">
          {reqs.error ? (
            <ErrorState error={reqs.error} onRetry={reqs.retry} />
          ) : (
            <DataTable
              label="Link requests"
              columns={columns}
              data={reqList}
              getRowId={(r) => r.id}
              empty={<EmptyState title="No requests yet" />}
              mobileCard={(r) => (
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-ink">
                      {r.id} · {r.schoolName}
                    </span>
                    <StatusChip tone={REQ_TONE[r.status]}>{t.status[r.status]}</StatusChip>
                  </div>
                  <p className="text-[12.5px] text-muted">
                    {r.studentId} · {r.createdAt} · {r.method ? METHOD_LABEL[r.method] : '—'}
                  </p>
                  {r.reason && <p className="text-[12.5px] text-muted">{r.reason}</p>}
                  {r.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="ghost" onClick={() => setDeciding(r.id)}>
                        Simulate
                      </Button>
                      <Button size="sm" variant="destructive-outline" onClick={() => setCancelling(r)}>
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
              )}
            />
          )}
        </div>
        {decidingReq && (
          <div className="border-t border-line p-4">
            <SchoolDecisionPanel request={decidingReq} onDecided={() => setDeciding(null)} />
          </div>
        )}
      </Card>

      {children.length > 0 && (
        <div className="rounded-card border border-dashed border-accent/60 bg-[#FFFAF0] p-4">
          <p className="flex items-center gap-2 text-[13px] font-semibold text-warning">
            <FlaskConical aria-hidden className="h-4 w-4" /> {t.demo.panel}: {t.demo.revoke}
          </p>
          <p className="mt-1 text-[12.5px] text-muted">{t.demo.note}</p>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <div>
              <Label htmlFor="revoke-child">Child</Label>
              <Select
                id="revoke-child"
                value={revokeId}
                onChange={(e) => setRevokeId(e.target.value)}
                className="w-auto min-w-[220px]"
              >
                <option value="">Choose a child…</option>
                {children.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} · {c.schoolShortName}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              variant="destructive-outline"
              disabled={!revokeId}
              onClick={async () => {
                const c = children.find((x) => x.id === revokeId);
                await childrenService.simulateRevoke(revokeId);
                setRevokeId('');
                invalidate();
                toast.warning(`${c?.schoolName} removed your link to ${c?.fullName} (simulated)`);
              }}
            >
              Simulate revoke
            </Button>
          </div>
        </div>
      )}

      <Card>
        <button
          type="button"
          aria-expanded={auditOpen}
          onClick={() => setAuditOpen((o) => !o)}
          className="flex w-full items-center justify-between p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span>
            <span className="block font-heading text-card font-semibold text-ink">Link activity log</span>
            <span className="text-[13px] text-muted">
              Every link event is recorded: who, when and how (mock audit).
            </span>
          </span>
          <ChevronDown
            aria-hidden
            className={`h-5 w-5 text-muted transition-transform ${auditOpen ? 'rotate-180' : ''}`}
          />
        </button>
        {auditOpen && (
          <ul className="divide-y divide-line border-t border-line">
            {(audit.data ?? []).map((a) => (
              <li key={a.id} className="grid gap-1 px-5 py-3 text-[13px] sm:grid-cols-[170px_1fr_1fr]">
                <span className="text-muted">{a.at}</span>
                <span className="font-semibold text-ink">
                  {a.action} · {a.requestId}
                </span>
                <span className="text-muted">
                  {a.actor} · {a.method} · {a.studentId}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Notice tone="info">
        Removing a link only affects what you can see. Your child’s records at school do not change.
      </Notice>

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title={`Remove your link to ${removing?.fullName ?? ''}?`}
        description={
          <>
            You will stop seeing {removing?.firstName}’s learning at {removing?.schoolName} right away.{' '}
            {removing?.firstName}’s records are not affected. To link again you will need a new request.
          </>
        }
        confirmLabel="Remove link"
        destructive
        typeToConfirm="REMOVE"
        onConfirm={async (typed) => {
          try {
            await childrenService.remove(removing!.id, typed);
            toast.success(`Link to ${removing!.fullName} removed`);
            setRemoving(null);
            invalidate();
          } catch (e) {
            toast.error(e instanceof ApiError ? e.message : 'Could not remove the link.');
          }
        }}
      />
      <ConfirmDialog
        open={!!cancelling}
        onOpenChange={(o) => !o && setCancelling(null)}
        title={`Cancel request ${cancelling?.id ?? ''}?`}
        description={`The request to ${cancelling?.schoolName} for Student ID ${cancelling?.studentId} will be withdrawn.`}
        confirmLabel="Cancel request"
        cancelLabel="Keep request"
        destructive
        onConfirm={async () => {
          await linkService.cancel(cancelling!.id);
          toast.success(`Request ${cancelling!.id} cancelled`);
          setCancelling(null);
          invalidate();
        }}
      />
    </div>
  );
}
