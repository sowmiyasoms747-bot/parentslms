import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckCircle2,
  Download,
  FileText,
  LogOut,
  MonitorSmartphone,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Avatar } from '@/components/common/Avatar';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Notice } from '@/components/common/Notice';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState, TableSkeleton } from '@/components/common/States';
import { StatusChip } from '@/components/common/StatusChip';
import { Tabs } from '@/components/common/Tabs';
import { FormField, fieldAria } from '@/components/forms/FormField';
import { OtpInput } from '@/components/forms/OtpInput';
import { PasswordField } from '@/components/forms/PasswordField';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Input, Select } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { flags } from '@/config/flags';
import { useApi } from '@/hooks/useApi';
import { t } from '@/i18n/en';
import { useBreadcrumbs } from '@/layouts/ParentContext';
import { passwordSchema } from '@/modules/auth/LoginPage';
import { NotificationPreferences } from '@/modules/notifications/NotificationPreferences';
import { ApiError } from '@/services/http';
import { useSession } from '@/store/session';
import { invalidate } from '@/store/ui';
import { downloadJson } from '@/utils/download';
import { formatMobile } from '@/utils/format';
import { settingsService } from './service';

const TABS = [
  { value: 'profile', label: 'Profile' },
  { value: 'security', label: 'Security' },
  { value: 'notifications', label: 'Notifications' },
  { value: 'privacy', label: 'Privacy & consent' },
];

/* ---------- Profile ---------- */

function ChangeContactDialog({
  field,
  open,
  onOpenChange,
}: {
  field: 'email' | 'mobile';
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const setParent = useSession((s) => s.setParent);
  const [value, setValue] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) {
      setValue('');
      setSent(false);
      setCode('');
      setError(null);
    }
  }, [open]);
  const valid =
    field === 'email' ? /^\S+@\S+\.\S+$/.test(value.trim()) : /^\d{10}$/.test(value.replace(/\D/g, ''));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={field === 'email' ? 'Change email' : 'Change mobile number'}
        description="We send a code to the new contact to verify it. Linked children stay linked."
      >
        <FormField
          id="new-contact"
          label={field === 'email' ? 'New email' : 'New mobile number'}
          error={!sent ? (error ?? undefined) : undefined}
        >
          <Input
            id="new-contact"
            type={field === 'email' ? 'email' : 'tel'}
            inputMode={field === 'mobile' ? 'numeric' : undefined}
            value={value}
            disabled={sent}
            onChange={(e) => setValue(e.target.value)}
          />
        </FormField>
        {sent && (
          <div className="mt-4 space-y-2">
            <p className="text-[13px] text-success">{t.onboarding.codeSent}. Demo: any 6 digits work.</p>
            <OtpInput
              value={code}
              onChange={setCode}
              idPrefix="contact-otp"
              invalid={!!error}
              label="Verification code"
            />
            {error && (
              <p role="alert" className="text-[13px] font-medium text-error">
                {error}
              </p>
            )}
          </div>
        )}
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {!sent ? (
            <Button disabled={!valid} onClick={() => setSent(true)}>
              {t.onboarding.sendCode}
            </Button>
          ) : (
            <Button
              disabled={code.length !== 6 || busy}
              onClick={async () => {
                setBusy(true);
                setError(null);
                try {
                  const r = await settingsService.changeContact(field, value.trim(), code);
                  setParent(r.parent);
                  toast.success(
                    field === 'email' ? 'Email changed and verified' : 'Mobile changed and verified',
                  );
                  onOpenChange(false);
                } catch (e) {
                  setError(e instanceof ApiError ? e.message : 'Could not change it.');
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? 'Verifying…' : 'Verify and save'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name'),
  language: z.enum(['English', 'Tamil', 'Hindi']),
});
type ProfileValues = z.infer<typeof profileSchema>;

function ProfileTab() {
  const parent = useSession((s) => s.parent)!;
  const setParent = useSession((s) => s.setParent);
  const [photo, setPhoto] = useState<string | undefined>(parent.photoUrl);
  const [contact, setContact] = useState<'email' | 'mobile' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: parent.fullName, language: parent.language },
  });
  const photoDirty = photo !== parent.photoUrl;

  const onSubmit = handleSubmit(async (v) => {
    const r = await settingsService.updateProfile({ ...v, photoUrl: photo ?? '' });
    setParent(r.parent);
    reset({ fullName: r.parent.fullName, language: r.parent.language });
    toast.success('Profile saved');
  });

  return (
    <Card>
      <CardHeader
        title="Profile"
        subtitle="Your details as a parent. The school keeps its own guardian record."
      />
      <form onSubmit={onSubmit} noValidate className="space-y-5 p-5">
        <div className="flex items-center gap-4">
          <Avatar name={parent.fullName} color="#DB2777" size={64} src={photo} />
          <div className="space-y-1">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              aria-label="Upload a profile photo"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (f.size > 1_000_000) {
                  toast.error('Choose an image under 1 MB.');
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => setPhoto(String(reader.result));
                reader.readAsDataURL(f);
              }}
            />
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
                <Upload /> Upload photo
              </Button>
              {photo && (
                <Button size="sm" variant="ghost" onClick={() => setPhoto(undefined)}>
                  Remove
                </Button>
              )}
            </div>
            <p className="text-[12px] text-muted">Upload is simulated: the photo stays in this browser.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="fullName" label="Full name" error={errors.fullName?.message}>
            <Input {...fieldAria('fullName', errors.fullName?.message)} {...register('fullName')} />
          </FormField>
          <FormField
            id="language"
            label="Preferred language"
            hint="Tamil and Hindi text is coming. The app stays in English for now."
          >
            <Select {...fieldAria('language', undefined, true)} {...register('language')}>
              <option>English</option>
              <option>Tamil</option>
              <option>Hindi</option>
            </Select>
          </FormField>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ['email', 'Email', parent.email, parent.emailVerified],
              ['mobile', 'Mobile', formatMobile(parent.mobile), parent.mobileVerified],
            ] as const
          ).map(([key, label, value, verified]) => (
            <div
              key={key}
              className="flex items-center justify-between gap-2 rounded-control border border-line p-3"
            >
              <div className="min-w-0">
                <p className="text-[12px] text-muted">{label}</p>
                <p className="truncate font-semibold text-ink">{value}</p>
                {verified && (
                  <StatusChip tone="success" className="mt-1" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                    Verified
                  </StatusChip>
                )}
              </div>
              <Button size="sm" variant="secondary" onClick={() => setContact(key)}>
                Change
              </Button>
            </div>
          ))}
        </div>
        <p className="text-[12.5px] text-muted">
          Changing your email or mobile needs a new verification code.
        </p>
        <div className="flex justify-end gap-2">
          <Button
            variant="secondary"
            disabled={(!isDirty && !photoDirty) || isSubmitting}
            onClick={() => {
              reset();
              setPhoto(parent.photoUrl);
            }}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={(!isDirty && !photoDirty) || isSubmitting}>
            {isSubmitting ? 'Saving…' : 'Save profile'}
          </Button>
        </div>
      </form>
      <ChangeContactDialog
        field={contact ?? 'email'}
        open={contact !== null}
        onOpenChange={(o) => !o && setContact(null)}
      />
    </Card>
  );
}

/* ---------- Security ---------- */

const pwSchema = z
  .object({
    current: z.string().min(1, 'Enter your current password'),
    next: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { path: ['confirm'], message: 'Passwords do not match' });
type PwValues = z.infer<typeof pwSchema>;

function SecurityTab() {
  const parent = useSession((s) => s.parent)!;
  const setParent = useSession((s) => s.setParent);
  const sessions = useApi(() => settingsService.sessions(), ['sessions']);
  const [signOutId, setSignOutId] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PwValues>({
    resolver: zodResolver(pwSchema),
    defaultValues: { current: '', next: '', confirm: '' },
  });

  const onSubmit = handleSubmit(async (v) => {
    try {
      await settingsService.changePassword(v.current, v.next);
      reset();
      toast.success('Password changed');
    } catch (e) {
      setError('current', { message: e instanceof ApiError ? e.message : 'Could not change the password.' });
    }
  });

  const target = sessions.data?.find((s) => s.id === signOutId);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader title="Change password" />
        <form onSubmit={onSubmit} noValidate className="space-y-4 p-5">
          <FormField id="current" label="Current password" error={errors.current?.message}>
            <PasswordField
              {...fieldAria('current', errors.current?.message)}
              autoComplete="current-password"
              {...register('current')}
            />
          </FormField>
          <FormField id="next" label="New password" error={errors.next?.message}>
            <PasswordField
              {...fieldAria('next', errors.next?.message)}
              autoComplete="new-password"
              showRules
              currentValue={watch('next')}
              {...register('next')}
            />
          </FormField>
          <FormField id="confirmPw" label="Confirm new password" error={errors.confirm?.message}>
            <PasswordField
              {...fieldAria('confirmPw', errors.confirm?.message)}
              autoComplete="new-password"
              {...register('confirm')}
            />
          </FormField>
          <div className="flex justify-end">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : 'Change password'}
            </Button>
          </div>
        </form>
      </Card>
      <div className="space-y-4">
        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-card font-semibold">Two-step sign-in</h2>
              <p className="text-[12.5px] text-muted">
                Ask for a code by SMS when you sign in on a new device.{' '}
                {flags.twoStep === 'optional' ? 'Optional.' : 'Required by your school.'} UI only in this
                demo.
              </p>
            </div>
            <Switch
              checked={parent.twoStep}
              aria-label="Two-step sign-in"
              onCheckedChange={async (on) => {
                const r = await settingsService.setTwoStep(on);
                setParent(r.parent);
                toast.success(on ? 'Two-step sign-in turned on (simulated)' : 'Two-step sign-in turned off');
              }}
            />
          </div>
        </Card>
        <Card>
          <CardHeader title="Active sessions" subtitle="Devices signed in to your account." />
          {sessions.error ? (
            <ErrorState error={sessions.error} onRetry={sessions.retry} />
          ) : !sessions.data ? (
            <TableSkeleton rows={3} />
          ) : (
            <ul className="divide-y divide-line px-5 pb-3 pt-2">
              {sessions.data.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-3">
                  <MonitorSmartphone aria-hidden className="h-5 w-5 text-muted" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">
                      {s.device} {s.current && <StatusChip tone="success">This device</StatusChip>}
                    </p>
                    <p className="text-[12.5px] text-muted">
                      {s.location} · {s.lastActive}
                    </p>
                  </div>
                  {!s.current && (
                    <Button size="sm" variant="secondary" onClick={() => setSignOutId(s.id)}>
                      <LogOut /> Sign out
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <ConfirmDialog
        open={!!signOutId}
        onOpenChange={(o) => !o && setSignOutId(null)}
        title={`Sign out ${target?.device ?? 'this device'}?`}
        description="That device will need your password next time."
        confirmLabel="Sign out device"
        destructive
        onConfirm={async () => {
          await settingsService.signOutSession(signOutId!);
          invalidate();
          setSignOutId(null);
          toast.success('Device signed out');
        }}
      />
    </div>
  );
}

/* ---------- Privacy ---------- */

function PrivacyTab() {
  const parent = useSession((s) => s.parent)!;
  const signOut = useSession((s) => s.signOut);
  const navigate = useNavigate();
  const [consentOpen, setConsentOpen] = useState(false);
  const [del, setDel] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-5">
        <h2 className="font-heading text-card font-semibold">Parental consent</h2>
        <p className="mt-1 text-[13px] text-muted">
          Privacy notice {parent.consent.version}, accepted {parent.consent.acceptedAt}.
        </p>
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => setConsentOpen(true)}>
          <FileText /> View notice
        </Button>
      </Card>
      <Card className="p-5">
        <h2 className="font-heading text-card font-semibold">Download my data</h2>
        <p className="mt-1 text-[13px] text-muted">
          A JSON file with your account, links, requests, preferences and notifications.
        </p>
        <Button
          variant="secondary"
          size="sm"
          className="mt-3"
          onClick={async () => {
            const data = await settingsService.exportData();
            downloadJson(`als-parent-data-${parent.id}.json`, data);
            toast.success('Your data file was downloaded');
          }}
        >
          <Download /> Download JSON
        </Button>
      </Card>
      <Card className="border-error/30 p-5">
        <h2 className="font-heading text-card font-semibold text-error">Delete account</h2>
        <p className="mt-1 text-[13px] text-muted">
          Removes all your child links and signs you out. Your children’s school records are not affected.
        </p>
        <Button variant="destructive-outline" size="sm" className="mt-3" onClick={() => setDel(true)}>
          <Trash2 /> Delete account
        </Button>
      </Card>
      <Card className="p-5">
        <h2 className="font-heading text-card font-semibold">Reset demo data</h2>
        <p className="mt-1 text-[13px] text-muted">
          Restores every demo account, child and notification, and signs you out.
        </p>
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => setResetOpen(true)}>
          <RotateCcw /> Reset demo data
        </Button>
      </Card>

      <Dialog open={consentOpen} onOpenChange={setConsentOpen}>
        <DialogContent
          title={`Privacy notice ${parent.consent.version}`}
          description={`Accepted ${parent.consent.acceptedAt}`}
        >
          <div className="space-y-2 text-sm leading-6 text-ink">
            <p>ALS shows you your linked child’s activity inside ALS so you can support their learning.</p>
            <p>
              We check your verified email or mobile against the guardian contact the school holds, or the
              school approves your request. IDs alone never give access.
            </p>
            <p>
              You never see unpublished marks, teacher drafts or other students’ data. You or the school can
              remove a link at any time.
            </p>
            <p className="text-muted">Demo text. The final notice comes from the legal team.</p>
          </div>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={del}
        onOpenChange={setDel}
        title={`Delete the account for ${parent.email}?`}
        description="All your child links are removed and you are signed out. This cannot be undone (reset demo data to restore it)."
        confirmLabel="Delete account"
        destructive
        typeToConfirm="DELETE"
        onConfirm={async (typed) => {
          await settingsService.deleteAccount(typed);
          signOut();
          toast.success('Account deleted');
          navigate('/login', { replace: true });
        }}
      />
      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset all demo data?"
        description="Every change you made in this browser is undone and you are signed out."
        confirmLabel="Reset demo data"
        destructive
        onConfirm={async () => {
          await settingsService.resetDemo();
          signOut();
          toast.success('Demo data reset');
          navigate('/login', { replace: true });
        }}
      />
    </div>
  );
}

export function SettingsPage() {
  const { tab = 'profile' } = useParams();
  const navigate = useNavigate();
  const current = TABS.find((x) => x.value === tab);
  useBreadcrumbs([
    { label: 'Home', to: '/parent' },
    { label: t.nav.settings, to: '/parent/settings/profile' },
    { label: current?.label ?? '' },
  ]);
  if (!current) return <Navigate to="/parent/settings/profile" replace />;

  return (
    <div className="space-y-5">
      <PageHeader title={t.nav.settings} subtitle="Your profile, sign-in, notifications and privacy." />
      <Tabs
        label="Settings sections"
        items={TABS}
        value={tab}
        onChange={(v) => navigate(`/parent/settings/${v}`)}
      />
      {tab === 'profile' && <ProfileTab />}
      {tab === 'security' && <SecurityTab />}
      {tab === 'notifications' && <NotificationPreferences />}
      {tab === 'privacy' && <PrivacyTab />}
      {tab !== 'notifications' && (
        <Notice tone="neutral" className="mt-2">
          Settings are saved to the demo data in this browser. Real enforcement and storage are backend tasks.
        </Notice>
      )}
    </div>
  );
}
