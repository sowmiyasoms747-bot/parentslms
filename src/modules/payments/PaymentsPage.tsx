import { AlertTriangle, CreditCard, Receipt, School, ShoppingCart, Shuffle } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { Notice } from '@/components/common/Notice';
import { PageHeader } from '@/components/common/PageHeader';
import { PlaceholderPanel } from '@/components/common/PlaceholderPanel';
import { StatusChip } from '@/components/common/StatusChip';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { flags } from '@/config/flags';
import { useBreadcrumbs, useParent } from '@/layouts/ParentContext';
import { cn } from '@/utils/cn';

const INVOICES = [
  { id: 'INV-P-0001', period: 'Apr 2027 – Mar 2028', item: 'Primary Explorer renewal', amount: '₹ 2,400' },
  { id: 'INV-P-0002', period: 'Apr 2027 – Mar 2028', item: 'Middle Achiever renewal', amount: '₹ 3,100' },
];

const OPTIONS = [
  {
    id: 'school',
    icon: School,
    title: 'School-wise (default)',
    body: 'The school buys the package for every student. Parents never pay in ALS. This is how it works today.',
  },
  {
    id: 'student',
    icon: ShoppingCart,
    title: 'Student-wise',
    body: 'Parents pay per child through a gateway such as Razorpay or Cashfree: checkout, receipts and refunds.',
  },
  {
    id: 'mixed',
    icon: Shuffle,
    title: 'Mixed',
    body: 'The school covers the base package; parents can add optional extras.',
  },
];

/** 11: placeholder. Behind the parentPayments flag; nothing here charges money. */
export function PaymentsPage() {
  useBreadcrumbs([{ label: 'Home', to: '/parent' }, { label: 'Payments' }]);
  const { children } = useParent();
  return (
    <div className="space-y-6">
      <PageHeader title="Fees & payments" subtitle="Who pays for ALS is still being decided." />
      <Notice
        tone="warning"
        icon={<AlertTriangle />}
        title={flags.parentPayments ? 'Coming soon' : 'Not active in this build'}
      >
        Your school’s package covers access to ALS. Nothing on this page charges money. School fees are not
        part of ALS.
      </Notice>
      <Card>
        <CardHeader title="Current access" />
        <ul className="divide-y divide-line px-5 pb-3 pt-2">
          {children.length === 0 && (
            <li className="py-3 text-sm text-muted">Link a child to see their package.</li>
          )}
          {children.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
              <Avatar name={c.fullName} color={c.avatarColor} size={32} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">{c.fullName}</p>
                <p className="text-[12.5px] text-muted">
                  {c.packageName} · {c.schoolName} · valid until {c.validUntil}
                </p>
              </div>
              <StatusChip tone="success">Paid by school</StatusChip>
            </li>
          ))}
        </ul>
      </Card>
      <Card aria-disabled="true">
        <CardHeader
          title="Invoices"
          subtitle="Preview only. Shown to agree the layout; no invoice is real."
          action={<StatusChip tone="neutral">Preview only</StatusChip>}
        />
        <div className="mt-3 overflow-x-auto opacity-60">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-y border-line bg-bg/60 text-left text-th font-semibold uppercase text-muted">
                <th scope="col" className="px-5 py-2.5">
                  Invoice
                </th>
                <th scope="col" className="px-5 py-2.5">
                  Item
                </th>
                <th scope="col" className="px-5 py-2.5">
                  Period
                </th>
                <th scope="col" className="px-5 py-2.5">
                  Amount
                </th>
                <th scope="col" className="px-5 py-2.5">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {INVOICES.map((i) => (
                <tr key={i.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-3 font-semibold">
                    <Receipt aria-hidden className="mr-1.5 inline h-4 w-4 text-muted" />
                    {i.id}
                  </td>
                  <td className="px-5 py-3">{i.item}</td>
                  <td className="px-5 py-3">{i.period}</td>
                  <td className="px-5 py-3">{i.amount}</td>
                  <td className="px-5 py-3">
                    <Button size="sm" disabled title="Payments are not active in this build">
                      <CreditCard /> Pay now
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="px-5 pb-4 pt-2 text-[12.5px] text-muted">
          “Pay now” is disabled because payments are not active in this build.
        </p>
      </Card>
      <Card className="p-5">
        <h2 className="font-heading text-card font-semibold">Decision needed before this page is built</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {OPTIONS.map((o) => {
            const Icon = o.icon;
            const current = o.id === flags.payer;
            return (
              <div
                key={o.id}
                className={cn(
                  'rounded-card border p-4',
                  current ? 'border-primary bg-info-bg/50' : 'border-line',
                )}
              >
                <Icon aria-hidden className="h-5 w-5 text-primary" />
                <p className="mt-2 font-semibold text-ink">{o.title}</p>
                <p className="mt-1 text-[12.5px] text-muted">{o.body}</p>
                {current && (
                  <StatusChip tone="info" className="mt-2">
                    Current setting
                  </StatusChip>
                )}
              </div>
            );
          })}
        </div>
        <PlaceholderPanel title="Feature flag: parentPayments" className="mt-4">
          Currently {flags.parentPayments ? 'on (shows “Coming soon”)' : 'off'}. Change it in
          src/config/flags.ts.
        </PlaceholderPanel>
      </Card>
    </div>
  );
}
