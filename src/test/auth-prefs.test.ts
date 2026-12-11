import { describe, expect, it } from 'vitest';
import { reloadDbFromStorage } from '@/mocks/db';
import { authService } from '@/modules/auth/service';
import { notificationsService } from '@/modules/notifications/service';
import { onboardingService } from '@/modules/onboarding/service';
import { useSession } from '@/store/session';
import { loginAs, rejects } from './helpers';

describe('Sign in and sign up', () => {
  it('sends Lakshmi to Family overview and the new parent to Link a child', async () => {
    expect((await authService.login('lakshmi.n@mail.demo', 'Parent@123')).next).toBe('/parent');
    expect((await authService.login('new.parent@mail.demo', 'Parent@123')).next).toBe('/parent/link');
  });

  it('shows an error for a wrong password and locks after 5 failures', async () => {
    const e = await rejects(authService.login('lakshmi.n@mail.demo', 'wrong'));
    expect(e.status).toBe(401);
    expect(e.message).toMatch(/incorrect/);
    for (let i = 0; i < 3; i++) await rejects(authService.login('lakshmi.n@mail.demo', 'wrong'));
    const locked = await rejects(authService.login('lakshmi.n@mail.demo', 'wrong'));
    expect(locked.code).toBe('LOGIN_LOCKED');
    expect((await rejects(authService.login('lakshmi.n@mail.demo', 'Parent@123'))).code).toBe('LOGIN_LOCKED');
  });

  it('refuses a duplicate sign-up email', async () => {
    const e = await rejects(
      authService.register({
        fullName: 'Someone',
        email: 'Lakshmi.N@mail.demo',
        mobile: '9000000000',
        password: 'Abcdefg1',
        consent: true,
      }),
    );
    expect(e.message).toBe('An account with this email already exists. Sign in instead.');
  });

  it('runs sign-up, verify email and mobile, then routes to linking', async () => {
    const s = await authService.register({
      fullName: 'Priya Ram',
      email: 'priya@mail.demo',
      mobile: '9000012345',
      password: 'Abcdefg1',
      consent: true,
    });
    expect(s.next).toBe('/parent/verify');
    expect(s.parent.id).toBe('PAR-0003');
    useSession.getState().signIn(s.token, s.parent);
    await onboardingService.verifyEmail();
    expect((await rejects(onboardingService.verifyMobile('123456'))).code).toBe('CODE_EXPIRED');
    await onboardingService.sendMobileOtp();
    expect((await rejects(onboardingService.sendMobileOtp())).code).toBe('TOO_SOON');
    const r = await onboardingService.verifyMobile('123456');
    expect(r.parent.mobileVerified && r.parent.emailVerified).toBe(true);
    expect(r.next).toBe('/parent/link');
  });
});

describe('Notification preferences', () => {
  it('persist after a reload and keep security alerts on', async () => {
    await loginAs();
    const p = await notificationsService.preferences();
    p.matrix.weekly.email = false;
    p.matrix.security.sms = false;
    p.quietHours.from = '22:00';
    await notificationsService.savePreferences(p);
    reloadDbFromStorage();
    const again = await notificationsService.preferences();
    expect(again.matrix.weekly.email).toBe(false);
    expect(again.quietHours.from).toBe('22:00');
    expect(again.matrix.security).toEqual({ inApp: true, email: true, sms: true, push: true });
    expect(again.overrides[0]!.studentId).toBe('ALS-SCH-0004-S032');
  });
});
