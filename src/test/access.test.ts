import { describe, expect, it } from 'vitest';
import { childrenService } from '@/modules/children/service';
import { dashboardService } from '@/modules/dashboard/service';
import { notificationsService } from '@/modules/notifications/service';
import { progressService } from '@/modules/progress/service';
import { resultsService } from '@/modules/results/service';
import { AARAV, DIYA, loginAs, NO_MATCH_ID, rejects } from './helpers';

describe('Cross-child access', () => {
  it('returns 403 for a child who is not linked to the parent', async () => {
    await loginAs();
    const e = await rejects(dashboardService.get(NO_MATCH_ID, 'week'));
    expect(e.status).toBe(403);
    expect(e.code).toBe('NOT_LINKED');
    expect((await rejects(resultsService.list(NO_MATCH_ID))).status).toBe(403);
  });

  it("denies another parent's child", async () => {
    await loginAs('new.parent@mail.demo');
    expect((await rejects(progressService.get(AARAV))).status).toBe(403);
    expect((await rejects(resultsService.detail(AARAV, 'WRK-0103'))).status).toBe(403);
  });

  it('removing a link revokes access immediately and leaves the other child alone', async () => {
    await loginAs();
    const bad = await rejects(childrenService.remove(AARAV, 'remove'));
    expect(bad.code).toBe('CONFIRM');
    await childrenService.remove(AARAV, 'REMOVE');
    expect((await rejects(dashboardService.get(AARAV, 'week'))).status).toBe(403);
    expect((await dashboardService.get(DIYA, 'week')).student.firstName).toBe('Diya');
    expect((await childrenService.list()).map((c) => c.id)).toEqual([DIYA]);
    const notes = await notificationsService.list();
    expect(notes[0]!.title).toBe('You removed the link to Aarav Narayanan');
    expect(notes.some((n) => n.studentId === AARAV)).toBe(false);
    const audit = await childrenService.audit();
    expect(audit[0]!.action).toBe('Link removed by parent');
  });

  it('a school revoke names the school in the notification', async () => {
    await loginAs();
    await childrenService.simulateRevoke(DIYA);
    const notes = await notificationsService.list();
    expect(notes[0]!.title).toBe('Lotus International removed your link to Diya Narayanan');
  });

  it('rejects requests without a session', async () => {
    expect((await rejects(childrenService.list())).status).toBe(401);
  });
});
