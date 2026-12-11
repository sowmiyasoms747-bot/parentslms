import { Lock } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import type { Channel, ChannelMatrix, PrefEvent } from '@/types';

export const CHANNELS: { id: Channel; label: string }[] = [
  { id: 'inApp', label: 'In-app' },
  { id: 'email', label: 'Email' },
  { id: 'sms', label: 'SMS' },
  { id: 'push', label: 'Push' },
];

export const EVENTS: { id: PrefEvent; label: string; hint?: string }[] = [
  { id: 'due', label: 'Due or overdue work' },
  { id: 'result', label: 'Result published' },
  { id: 'liveReminder', label: 'Live class reminder' },
  { id: 'liveMissed', label: 'Child did not join a live class' },
  { id: 'badge', label: 'Badge or certificate' },
  { id: 'weekly', label: 'Weekly summary', hint: 'Sunday 6 PM' },
  { id: 'announcements', label: 'School announcements' },
  { id: 'security', label: 'Security alerts', hint: 'Always on' },
];

/** Event × channel toggles. Security alerts are locked on. */
export function NotificationToggleMatrix({
  value,
  onChange,
  events = EVENTS,
  idPrefix = 'pref',
}: {
  value: Partial<ChannelMatrix>;
  onChange: (event: PrefEvent, channel: Channel, on: boolean) => void;
  events?: typeof EVENTS;
  idPrefix?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-sm">
        <thead>
          <tr className="border-y border-line bg-bg/60 text-th font-semibold uppercase text-muted">
            <th scope="col" className="px-4 py-2.5 text-left">
              Event
            </th>
            {CHANNELS.map((c) => (
              <th key={c.id} scope="col" className="px-4 py-2.5 text-center">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {events.map((e) => {
            const locked = e.id === 'security';
            const row = value[e.id] ?? { inApp: false, email: false, sms: false, push: false };
            return (
              <tr key={e.id} className="border-b border-line last:border-0">
                <th scope="row" className="px-4 py-3 text-left font-medium text-ink">
                  <span className="flex items-center gap-1.5">
                    {locked && <Lock aria-hidden className="h-3.5 w-3.5 text-muted" />}
                    {e.label}
                  </span>
                  {e.hint && <span className="block text-[12px] font-normal text-muted">{e.hint}</span>}
                </th>
                {CHANNELS.map((c) => (
                  <td key={c.id} className="px-4 py-3 text-center">
                    <Switch
                      id={`${idPrefix}-${e.id}-${c.id}`}
                      checked={locked ? true : row[c.id]}
                      disabled={locked}
                      onCheckedChange={(on) => onChange(e.id, c.id, on)}
                      aria-label={`${e.label}: ${c.label}${locked ? ' (always on, cannot be turned off)' : ''}`}
                      title={locked ? 'Security alerts are always on' : undefined}
                    />
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
