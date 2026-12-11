import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, EyeOff, Lock } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Notice } from '@/components/common/Notice';
import { FormField, fieldAria } from '@/components/forms/FormField';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input, Select } from '@/components/ui/input';
import { useApi } from '@/hooks/useApi';
import { t } from '@/i18n/en';
import { OnboardingLayout } from '@/layouts/OnboardingLayout';
import { childrenService } from '@/modules/children/service';
import { ApiError } from '@/services/http';
import { useSession } from '@/store/session';
import { invalidate } from '@/store/ui';
import type { LookupResult, Relationship } from '@/types';
import { SCHOOL_ID_RE, STUDENT_ID_RE } from '@/utils/ids';
import { linkService } from './service';

const schema = z
  .object({
    schoolId: z.string().trim().toUpperCase().regex(SCHOOL_ID_RE, 'Use the format ALS-SCH-0000'),
    studentId: z.string().trim().toUpperCase().regex(STUDENT_ID_RE, 'Use the format ALS-SCH-0000-S000'),
    relationship: z.enum(['Mother', 'Father', 'Guardian', 'Other'], {
      errorMap: () => ({ message: 'Choose your relationship' }),
    }),
    confirm: z.boolean().refine((v) => v, 'Please confirm you are the parent or guardian'),
  })
  .refine((v) => v.studentId.startsWith(v.schoolId), {
    path: ['studentId'],
    message: 'The Student ID should start with the School ID',
  });
type Values = z.input<typeof schema>;

export function LinkChildPage() {
  const navigate = useNavigate();
  const parent = useSession((s) => s.parent);
  const kids = useApi(() => childrenService.list(), ['children']);
  const [lookup, setLookup] = useState<LookupResult | null>(null);
  const [banner, setBanner] = useState<{ text: string; requestId?: string } | null>(null);
  const [checking, setChecking] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    trigger,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      schoolId: '',
      studentId: '',
      relationship: (parent?.relationshipDefault ?? '') as Relationship,
      confirm: false,
    },
  });

  const applyError = (e: unknown) => {
    if (!(e instanceof ApiError)) {
      setBanner({ text: 'Something went wrong. Try again.' });
      return;
    }
    if (e.code === 'SCHOOL_NOT_FOUND' || e.code === 'INVALID_SCHOOL_ID')
      setError('schoolId', { message: e.message });
    else if (['STUDENT_NOT_FOUND', 'INVALID_STUDENT_ID', 'ALREADY_LINKED'].includes(e.code))
      setError('studentId', { message: e.message });
    else if (e.code === 'REQUEST_OPEN')
      setBanner({ text: e.message, requestId: String(e.data.requestId ?? '') });
    else setBanner({ text: e.message });
  };

  const check = async () => {
    setBanner(null);
    setLookup(null);
    const ok = await trigger(['schoolId', 'studentId']);
    if (!ok) return;
    setChecking(true);
    try {
      const v = getValues();
      setLookup(await linkService.lookup(v.schoolId.trim().toUpperCase(), v.studentId.trim().toUpperCase()));
    } catch (e) {
      applyError(e);
    } finally {
      setChecking(false);
    }
  };

  const onSubmit = handleSubmit(async (raw) => {
    const v = schema.parse(raw);
    setBanner(null);
    try {
      if (!lookup) setLookup(await linkService.lookup(v.schoolId, v.studentId));
      const r = await linkService.create({
        schoolId: v.schoolId,
        studentId: v.studentId,
        relationship: v.relationship,
        confirm: v.confirm,
      });
      invalidate();
      if (r.status === 'verifying') {
        toast.success(t.onboarding.codeSent);
        navigate(`/parent/link/${r.id}/verify`);
      } else {
        toast.success(t.link.simulated);
        navigate(`/parent/link/${r.id}/pending`);
      }
    } catch (e) {
      setLookup(null);
      applyError(e);
    }
  });

  const idField = register('schoolId');
  const stField = register('studentId');
  const hasChildren = (kids.data?.length ?? 0) > 0;

  return (
    <OnboardingLayout step={2} backToPortal={hasChildren}>
      <Card className="p-6">
        <h1 className="font-heading text-[24px] font-bold text-ink">{t.link.title}</h1>
        <p className="mt-1 text-sm text-muted">{t.link.sub}</p>
        {banner && (
          <Notice
            tone={banner.text.includes('locked') ? 'error' : 'warning'}
            icon={banner.text.includes('locked') ? <Lock /> : undefined}
            className="mt-4"
          >
            <span role="alert">{banner.text}</span>{' '}
            {banner.requestId && (
              <Link className="font-semibold underline" to="/parent/children">
                Open My children
              </Link>
            )}
          </Notice>
        )}
        <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="schoolId"
              label={t.link.schoolId}
              hint={t.link.schoolHint}
              error={errors.schoolId?.message}
            >
              <Input
                {...fieldAria('schoolId', errors.schoolId?.message, true)}
                placeholder="ALS-SCH-0001"
                autoCapitalize="characters"
                spellCheck={false}
                {...idField}
                onChange={(e) => {
                  e.target.value = e.target.value.toUpperCase();
                  setLookup(null);
                  void idField.onChange(e);
                }}
              />
            </FormField>
            <FormField
              id="studentId"
              label={t.link.studentId}
              hint={t.link.studentHint}
              error={errors.studentId?.message}
            >
              <Input
                {...fieldAria('studentId', errors.studentId?.message, true)}
                placeholder="ALS-SCH-0001-S014"
                autoCapitalize="characters"
                spellCheck={false}
                {...stField}
                onChange={(e) => {
                  e.target.value = e.target.value.toUpperCase();
                  setLookup(null);
                  void stField.onChange(e);
                }}
              />
            </FormField>
          </div>

          {lookup ? (
            <div
              className="space-y-2 rounded-card border border-success/30 bg-success-bg/60 p-4"
              role="status"
            >
              <p className="flex items-center gap-2 text-sm font-semibold text-success">
                <CheckCircle2 aria-hidden className="h-4 w-4" /> {t.link.schoolFound}: {lookup.school.name},{' '}
                {lookup.school.city}
              </p>
              <p className="flex items-center gap-2 text-sm font-semibold text-success">
                <CheckCircle2 aria-hidden className="h-4 w-4" /> {t.link.studentFound}
              </p>
              <p className="flex items-center gap-2 text-[12.5px] text-muted">
                <EyeOff aria-hidden className="h-3.5 w-3.5" /> {t.link.nameHidden}
              </p>
            </div>
          ) : (
            <Button variant="secondary" onClick={check} disabled={checking}>
              {checking ? t.link.checking : t.link.check}
            </Button>
          )}

          <FormField
            id="relationship"
            label={t.link.relationship}
            error={errors.relationship?.message}
            className="max-w-xs"
          >
            <Select
              {...fieldAria('relationship', errors.relationship?.message)}
              {...register('relationship')}
            >
              <option value="">Choose…</option>
              {['Mother', 'Father', 'Guardian', 'Other'].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
          </FormField>

          <Controller
            control={control}
            name="confirm"
            render={({ field }) => (
              <div>
                <label className="flex cursor-pointer gap-2.5 text-[13px] leading-5 text-ink">
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(c) => field.onChange(c === true)}
                    aria-invalid={errors.confirm ? true : undefined}
                    aria-describedby={errors.confirm ? 'confirm-error' : undefined}
                  />
                  {t.link.confirm}
                </label>
                {errors.confirm && (
                  <p id="confirm-error" role="alert" className="mt-1.5 text-[12.5px] font-medium text-error">
                    {errors.confirm.message}
                  </p>
                )}
              </div>
            )}
          />

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button type="submit" size="lg" disabled={isSubmitting}>
              {isSubmitting ? 'Sending…' : t.link.continue}
            </Button>
            <Button variant="ghost" onClick={() => navigate('/parent')}>
              {t.link.skip}
            </Button>
          </div>
        </form>
        <Notice tone="neutral" className="mt-6">
          Demo IDs: <strong>ALS-SCH-0001-S020</strong> (contact matches, OTP path) ·{' '}
          <strong>ALS-SCH-0003-S007</strong> (no match, school approval). School IDs are the first part.
        </Notice>
      </Card>
    </OnboardingLayout>
  );
}
