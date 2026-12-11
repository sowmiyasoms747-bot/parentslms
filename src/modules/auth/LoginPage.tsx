import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronDown, Info } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Logo, Mascot } from '@/components/common/Brand';
import { Notice } from '@/components/common/Notice';
import { Tabs } from '@/components/common/Tabs';
import { FormField, fieldAria } from '@/components/forms/FormField';
import { PasswordField } from '@/components/forms/PasswordField';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input, Label, Select } from '@/components/ui/input';
import { useUrlParam } from '@/hooks/useUrlState';
import { t } from '@/i18n/en';
import { DemoBadge } from '@/layouts/Header';
import { ApiError } from '@/services/http';
import { useSession } from '@/store/session';
import { authService } from './service';

const ROLES = ['Super Admin', 'Content Creator', 'School Admin', 'Teacher', 'Student', 'Parent'] as const;

const signInSchema = z.object({
  email: z.string().trim().min(1, 'Enter your registered email').email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
  remember: z.boolean(),
});
type SignInValues = z.infer<typeof signInSchema>;

export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters')
  .regex(/\d/, 'Include a number')
  .regex(/[A-Z]/, 'Include a capital letter');

const createSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name'),
    email: z.string().trim().min(1, 'Enter your email').email('Enter a valid email'),
    mobile: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s-]/g, ''))
      .pipe(z.string().regex(/^\d{10}$/, 'Enter a 10-digit mobile number')),
    password: passwordSchema,
    confirm: z.string().min(1, 'Confirm your password'),
    consent: z.boolean().refine((v) => v, 'Please accept to continue'),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' });
type CreateValues = z.input<typeof createSchema>;

const DEMO_ACCOUNTS = [
  { email: 'lakshmi.n@mail.demo', password: 'Parent@123', note: 'Two linked children (Aarav, Diya)' },
  { email: 'new.parent@mail.demo', password: 'Parent@123', note: 'Verified, no children yet' },
];

function SignInForm({ onCreate }: { onCreate: () => void }) {
  const signIn = useSession((s) => s.signIn);
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '', remember: true },
  });

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    try {
      const s = await authService.login(v.email, v.password);
      signIn(s.token, s.parent);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(s.next === '/parent' && from?.startsWith('/parent') ? from : s.next, { replace: true });
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : 'Could not sign in. Try again.');
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {formError && (
        <Notice tone="error" className="!items-start">
          <span role="alert">{formError}</span>
        </Notice>
      )}
      <FormField id="email" label={t.login.email} error={errors.email?.message}>
        <Input
          {...fieldAria('email', errors.email?.message)}
          type="email"
          autoComplete="email"
          {...register('email')}
        />
      </FormField>
      <FormField id="password" label={t.login.password} error={errors.password?.message}>
        <PasswordField
          {...fieldAria('password', errors.password?.message)}
          autoComplete="current-password"
          {...register('password')}
        />
      </FormField>
      <div className="flex items-center justify-between">
        <Controller
          control={control}
          name="remember"
          render={({ field }) => (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
              <Checkbox
                checked={field.value}
                onCheckedChange={(c) => field.onChange(c === true)}
                aria-label={t.login.remember}
              />
              {t.login.remember}
            </label>
          )}
        />
        <Button
          variant="link"
          size="sm"
          onClick={async () => {
            const email = getValues('email');
            if (!z.string().email().safeParse(email).success) {
              setError('email', { message: t.login.forgotNeedEmail });
              return;
            }
            await authService.forgot(email);
            toast.success(t.login.forgotSent);
          }}
        >
          {t.login.forgot}
        </Button>
      </div>
      <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
        {isSubmitting ? t.login.signingIn : t.login.signIn}
      </Button>
      <p className="text-center text-sm text-muted">
        New to ALS?{' '}
        <button type="button" onClick={onCreate} className="font-semibold text-primary hover:underline">
          {t.login.createAccount}
        </button>
      </p>
      <div className="rounded-control border border-line">
        <button
          type="button"
          aria-expanded={demoOpen}
          aria-controls="demo-accounts"
          onClick={() => setDemoOpen((o) => !o)}
          className="flex w-full items-center justify-between px-3 py-2.5 text-[13px] font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {t.login.demoAccounts}
          <ChevronDown
            aria-hidden
            className={`h-4 w-4 transition-transform ${demoOpen ? 'rotate-180' : ''}`}
          />
        </button>
        {demoOpen && (
          <ul id="demo-accounts" className="space-y-2 border-t border-line p-3">
            {DEMO_ACCOUNTS.map((a) => (
              <li key={a.email} className="flex items-center justify-between gap-2 text-[12.5px]">
                <span>
                  <span className="block font-semibold text-ink">{a.email}</span>
                  <span className="text-muted">
                    {a.password} · {a.note}
                  </span>
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setValue('email', a.email);
                    setValue('password', a.password);
                  }}
                >
                  Use
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </form>
  );
}

function CreateAccountForm({ onSignIn }: { onSignIn: () => void }) {
  const signIn = useSession((s) => s.signIn);
  const navigate = useNavigate();
  const [duplicate, setDuplicate] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { fullName: '', email: '', mobile: '', password: '', confirm: '', consent: false },
  });
  const pw = watch('password');

  const onSubmit = handleSubmit(async (raw) => {
    setDuplicate(false);
    const v = createSchema.parse(raw);
    try {
      const s = await authService.register({
        fullName: v.fullName,
        email: v.email,
        mobile: v.mobile,
        password: v.password,
        consent: v.consent,
      });
      signIn(s.token, s.parent);
      toast.success('Account created. Now verify your email and mobile.');
      navigate('/parent/verify', { replace: true });
    } catch (e) {
      if (e instanceof ApiError && e.code === 'EMAIL_EXISTS') {
        setDuplicate(true);
        setError('email', { message: t.login.duplicateEmail });
      } else
        setError('root', { message: e instanceof ApiError ? e.message : 'Could not create the account.' });
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {errors.root?.message && (
        <Notice tone="error">
          <span role="alert">{errors.root.message}</span>
        </Notice>
      )}
      <FormField id="fullName" label={t.login.fullName} error={errors.fullName?.message}>
        <Input
          {...fieldAria('fullName', errors.fullName?.message)}
          autoComplete="name"
          {...register('fullName')}
        />
      </FormField>
      <FormField id="regEmail" label={t.login.regEmail} error={errors.email?.message}>
        <Input
          {...fieldAria('regEmail', errors.email?.message)}
          type="email"
          autoComplete="email"
          {...register('email')}
        />
      </FormField>
      {duplicate && (
        <Button variant="link" size="sm" onClick={onSignIn}>
          Sign in instead
        </Button>
      )}
      <FormField id="mobile" label={t.login.mobile} hint={t.login.mobileHint} error={errors.mobile?.message}>
        <div className="flex">
          <span className="inline-flex items-center rounded-l-control border border-r-0 border-line bg-bg px-3 text-sm text-muted">
            +91
          </span>
          <Input
            {...fieldAria('mobile', errors.mobile?.message, true)}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            className="rounded-l-none"
            {...register('mobile')}
          />
        </div>
      </FormField>
      <FormField id="newPassword" label={t.login.password} error={errors.password?.message}>
        <PasswordField
          {...fieldAria('newPassword', errors.password?.message)}
          autoComplete="new-password"
          showRules
          currentValue={pw}
          {...register('password')}
        />
      </FormField>
      <FormField id="confirm" label={t.login.confirmPassword} error={errors.confirm?.message}>
        <PasswordField
          {...fieldAria('confirm', errors.confirm?.message)}
          autoComplete="new-password"
          {...register('confirm')}
        />
      </FormField>
      <Controller
        control={control}
        name="consent"
        render={({ field }) => (
          <div>
            <label className="flex cursor-pointer gap-2.5 text-[13px] leading-5 text-ink">
              <Checkbox
                checked={field.value}
                onCheckedChange={(c) => field.onChange(c === true)}
                aria-invalid={errors.consent ? true : undefined}
                aria-describedby={errors.consent ? 'consent-error' : undefined}
              />
              <span>{t.login.consent}</span>
            </label>
            {errors.consent && (
              <p id="consent-error" role="alert" className="mt-1.5 text-[12.5px] font-medium text-error">
                {errors.consent.message}
              </p>
            )}
          </div>
        )}
      />
      <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
        {isSubmitting ? t.login.creating : t.login.createAccount}
      </Button>
      <p className="text-center text-sm text-muted">
        Already registered?{' '}
        <button type="button" onClick={onSignIn} className="font-semibold text-primary hover:underline">
          {t.login.signIn}
        </button>
      </p>
    </form>
  );
}

export function LoginPage() {
  const token = useSession((s) => s.token);
  const [tab, setTab] = useUrlParam('tab', 'signin');
  const [role, setRole] = useState<(typeof ROLES)[number]>('Parent');
  if (token) return <Navigate to="/parent" replace />;
  const creating = tab === 'create';

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className="relative flex flex-col overflow-hidden bg-gradient-to-br from-navy-start to-navy-deep px-6 py-6 text-white sm:px-10 lg:py-10">
        <div className="flex items-center justify-between">
          <Logo dark subtitle={t.app.org} />
          <DemoBadge className="lg:hidden" />
        </div>
        <div className="mt-6 flex items-end gap-4 lg:mt-auto lg:block">
          <div className="flex-1">
            <h1 className="font-heading text-[24px] font-bold leading-tight sm:text-[32px] lg:text-[40px]">
              {creating ? t.login.createHeadline : t.login.headline}
            </h1>
            <p className="mt-3 hidden max-w-md text-[15px] leading-6 text-white/80 sm:block">
              {creating ? t.login.createSub : t.login.sub}
            </p>
          </div>
          <Mascot variant={3} className="h-20 w-20 shrink-0 sm:h-28 sm:w-28 lg:mt-8 lg:h-44 lg:w-44" />
        </div>
        <p className="mt-auto hidden pt-8 text-[12px] text-white/60 lg:block">
          Frontend demo · mock data only. Nothing here talks to a real server.
        </p>
      </section>

      <section className="flex items-start justify-center bg-bg px-4 py-8 sm:px-8 lg:items-center">
        <div className="w-full max-w-[440px] rounded-card border border-line bg-surface p-6 shadow-card sm:p-8">
          <div className="mb-5 hidden items-center justify-between lg:flex">
            <h2 className="font-heading text-[22px] font-bold text-ink">
              {creating ? t.login.createAccount : t.login.signIn}
            </h2>
            <DemoBadge />
          </div>
          <div className="mb-5">
            <Label htmlFor="role">{t.login.role}</Label>
            <Select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value as (typeof ROLES)[number])}
            >
              {ROLES.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
          </div>
          {role !== 'Parent' ? (
            <Notice tone="info" icon={<Info />}>
              {t.login.otherRole}
            </Notice>
          ) : (
            <>
              <Tabs
                label="Sign in or create account"
                className="mb-5"
                value={creating ? 'create' : 'signin'}
                onChange={setTab}
                items={[
                  { value: 'signin', label: t.login.signIn },
                  { value: 'create', label: t.login.createAccount },
                ]}
              />
              {creating ? (
                <CreateAccountForm onSignIn={() => setTab('signin')} />
              ) : (
                <SignInForm onCreate={() => setTab('create')} />
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
