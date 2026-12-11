import { Moon, Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Avatar } from '@/components/common/Avatar';
import { ErrorState, TableSkeleton } from '@/components/common/States';
import { CHANNELS, EVENTS, NotificationToggleMatrix } from '@/components/forms/NotificationToggleMatrix';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Input, Label, Select } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useApi } from '@/hooks/useApi';
import { useParent } from '@/layouts/ParentContext';
import { invalidate } from '@/store/ui';
import type { ChildOverride, ChannelMatrix, Preferences } from '@/types';
import { notificationsService } from './service';

const OVERRIDE_EVENTS = EVENTS.filter((e) => e.id !== 'security' && e.id !== 'weekly');

function summarize(o: ChildOverride): string {
  const parts = Object.entries(o.rules).map(([ev, ch]) => {
    const label = EVENTS.find((e) => e.id === ev)?.label ?? ev;
    const on = CHANNELS.filter((c) => ch?.[c.id]).map((c) => c.label.toLowerCase());
    return on.length === 0 ? `${label} off` : `${label} by ${on.join(', ')} only`;
  });
  return parts.length ? parts.join(' · ') : 'Same as the defaults';
}

function OverrideDialog({
  open,
  onOpenChange,
  initial,
  base,
  usedIds,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initial: ChildOverride | null;
  base: ChannelMatrix;
  usedIds: string[];
  onSave: (o: ChildOverride) => void;
}) {
  const { children } = useParent();
  const choices = children.filter((c) => !usedIds.includes(c.id) || c.id === initial?.studentId);
  const [studentId, setStudentId] = useState('');
  const [rules, setRules] = useState<ChildOverride['rules']>({});
  useEffect(() => {
    if (!open) return;
    setStudentId(initial?.studentId ?? choices[0]?.id ?? '');
    setRules(structuredClone(initial?.rules ?? {}));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const merged = Object.fromEntries(
    OVERRIDE_EVENTS.map((e) => [e.id, rules[e.id] ?? base[e.id]]),
  ) as Partial<ChannelMatrix>;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={initial ? 'Edit child override' : 'Add child override'}
        description="Change how you hear about one child. Anything you do not change follows your defaults."
        className="max-w-[640px]"
      >
        <Label htmlFor="override-child">Child</Label>
        <Select
          id="override-child"
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
          disabled={!!initial}
        >
          {choices.map((c) => (
            <option key={c.id} value={c.id}>
              {c.fullName}
            </option>
          ))}
        </Select>
        <div className="mt-4 rounded-card border border-line">
          <NotificationToggleMatrix
            idPrefix="override"
            events={OVERRIDE_EVENTS}
            value={merged}
            onChange={(ev, ch, on) => setRules((r) => ({ ...r, [ev]: { ...(r[ev] ?? base[ev]), [ch]: on } }))}
          />
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={!studentId}
            onClick={() => {
              onSave({ studentId, rules });
              onOpenChange(false);
            }}
          >
            Apply override
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function NotificationPreferences() {
  const { children } = useParent();
  const q = useApi(() => notificationsService.preferences(), ['preferences']);
  const [draft, setDraft] = useState<Preferences | null>(null);
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState<{ open: boolean; edit: ChildOverride | null }>({
    open: false,
    edit: null,
  });

  useEffect(() => {
    if (q.data && !draft) setDraft(structuredClone(q.data));
  }, [q.data, draft]);

  if (q.error) return <ErrorState error={q.error} onRetry={q.retry} />;
  if (!draft || !q.data) return <TableSkeleton rows={8} />;

  const dirty = JSON.stringify(draft) !== JSON.stringify(q.data);

  const save = async () => {
    setSaving(true);
    try {
      const saved = await notificationsService.savePreferences(draft);
      setDraft(structuredClone(saved));
      invalidate();
      toast.success('Notification preferences saved');
    } catch {
      toast.error('Could not save preferences. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Notification preferences"
          subtitle="Choose how you hear about each kind of update. Applies to all children unless you add an override."
        />
        <div className="mt-4">
          <NotificationToggleMatrix
            value={draft.matrix}
            onChange={(ev, ch, on) =>
              setDraft((d) =>
                d ? { ...d, matrix: { ...d.matrix, [ev]: { ...d.matrix[ev], [ch]: on } } } : d,
              )
            }
          />
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-heading text-card font-semibold">
                <Moon aria-hidden className="h-5 w-5 text-primary" /> Quiet hours
              </h2>
              <p className="text-[12.5px] text-muted">
                No SMS or push during these hours. Security alerts still arrive.
              </p>
            </div>
            <Switch
              checked={draft.quietHours.enabled}
              onCheckedChange={(on) =>
                setDraft((d) => (d ? { ...d, quietHours: { ...d.quietHours, enabled: on } } : d))
              }
              aria-label="Quiet hours"
            />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="qh-from">From</Label>
              <Input
                id="qh-from"
                type="time"
                value={draft.quietHours.from}
                disabled={!draft.quietHours.enabled}
                onChange={(e) =>
                  setDraft((d) => (d ? { ...d, quietHours: { ...d.quietHours, from: e.target.value } } : d))
                }
              />
            </div>
            <div>
              <Label htmlFor="qh-to">To</Label>
              <Input
                id="qh-to"
                type="time"
                value={draft.quietHours.to}
                disabled={!draft.quietHours.enabled}
                onChange={(e) =>
                  setDraft((d) => (d ? { ...d, quietHours: { ...d.quietHours, to: e.target.value } } : d))
                }
              />
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-card font-semibold">Child overrides</h2>
              <p className="text-[12.5px] text-muted">Different settings for one child.</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              disabled={children.length === 0 || draft.overrides.length >= children.length}
              title={
                draft.overrides.length >= children.length
                  ? 'Every linked child already has an override'
                  : undefined
              }
              onClick={() => setDialog({ open: true, edit: null })}
            >
              <Plus /> Add override
            </Button>
          </div>
          <ul className="mt-3 space-y-2">
            {draft.overrides.length === 0 && (
              <li className="text-sm text-muted">No overrides. All children follow your defaults.</li>
            )}
            {draft.overrides.map((o) => {
              const c = children.find((x) => x.id === o.studentId);
              if (!c) return null;
              return (
                <li
                  key={o.studentId}
                  className="flex items-center gap-3 rounded-control border border-line p-3"
                >
                  <Avatar name={c.fullName} color={c.avatarColor} size={30} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">{c.fullName}</p>
                    <p className="text-[12.5px] text-muted">{summarize(o)}</p>
                  </div>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Edit override for ${c.firstName}`}
                    onClick={() => setDialog({ open: true, edit: o })}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Remove override for ${c.firstName}`}
                    onClick={() =>
                      setDraft((d) =>
                        d ? { ...d, overrides: d.overrides.filter((x) => x.studentId !== o.studentId) } : d,
                      )
                    }
                  >
                    <Trash2 />
                  </Button>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
      <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 rounded-card border border-line bg-surface/95 p-3 backdrop-blur">
        {dirty && (
          <span className="mr-auto text-[13px] font-medium text-warning">You have unsaved changes</span>
        )}
        <Button
          variant="secondary"
          disabled={!dirty || saving}
          onClick={() => setDraft(structuredClone(q.data!))}
        >
          Cancel
        </Button>
        <Button disabled={!dirty || saving} onClick={save}>
          {saving ? 'Saving…' : 'Save preferences'}
        </Button>
      </div>
      <OverrideDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((s) => ({ ...s, open }))}
        initial={dialog.edit}
        base={draft.matrix}
        usedIds={draft.overrides.map((o) => o.studentId)}
        onSave={(o) =>
          setDraft((d) =>
            d ? { ...d, overrides: [...d.overrides.filter((x) => x.studentId !== o.studentId), o] } : d,
          )
        }
      />
    </div>
  );
}
