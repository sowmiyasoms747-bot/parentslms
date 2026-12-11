import { describe, expect, it } from 'vitest';
import { childrenService } from '@/modules/children/service';
import { linkService } from '@/modules/link/service';
import { notificationsService } from '@/modules/notifications/service';
import { loginAs, MATCH_ID, NO_MATCH_ID, rejects } from './helpers';

describe('Link a child', () => {
  it('links by guardian OTP and never reveals the name before verification', async () => {
    await loginAs();
    const lookup = await linkService.lookup('ALS-SCH-0001', MATCH_ID);
    expect(lookup.school.name).toBe('Greenfield Public School');
    expect(JSON.stringify(lookup)).not.toMatch(/Meera/);

    const req = await linkService.create({
      schoolId: 'ALS-SCH-0001',
      studentId: MATCH_ID,
      relationship: 'Mother',
      confirm: true,
    });
    expect(req.id).toBe('LNK-0015');
    expect(req.status).toBe('verifying');
    expect(req.maskedParentMobile).toBe('+91 98••• ••345');
    expect(JSON.stringify(req)).not.toMatch(/Meera|Narayanan/);

    const wrong = await rejects(linkService.verify(req.id, '111111'));
    expect(wrong.code).toBe('WRONG_CODE');
    expect(wrong.data.attemptsLeft).toBe(4);

    const done = await linkService.verify(req.id, '246810');
    expect(done.status).toBe('verified');
    expect(done.student?.fullName).toBe('Meera Narayanan');

    const kids = await childrenService.list();
    expect(kids.map((k) => k.id)).toContain(MATCH_ID);
    const audit = await childrenService.audit();
    expect(audit.some((a) => a.requestId === req.id && a.action === 'Link verified')).toBe(true);
  });

  it('expires the request and locks linking after 5 wrong codes', async () => {
    await loginAs();
    const req = await linkService.create({
      schoolId: 'ALS-SCH-0001',
      studentId: MATCH_ID,
      relationship: 'Mother',
      confirm: true,
    });
    for (let i = 4; i >= 1; i--) {
      const e = await rejects(linkService.verify(req.id, '000000'));
      expect(e.data.attemptsLeft).toBe(i);
    }
    const last = await rejects(linkService.verify(req.id, '000000'));
    expect(last.status).toBe(423);
    expect((await linkService.get(req.id)).status).toBe('expired');
    const locked = await rejects(linkService.lookup('ALS-SCH-0001', MATCH_ID));
    expect(locked.code).toBe('LINK_LOCKED');
    expect((await childrenService.list()).map((k) => k.id)).not.toContain(MATCH_ID);
  });

  it('creates a pending request when contacts do not match; approval adds the child', async () => {
    await loginAs();
    const req = await linkService.create({
      schoolId: 'ALS-SCH-0003',
      studentId: NO_MATCH_ID,
      relationship: 'Mother',
      confirm: true,
    });
    expect(req.status).toBe('pending');
    expect(req.method).toBe('school_approval');
    expect(req.student).toBeUndefined();
    expect(JSON.stringify(req)).not.toMatch(/Ishaan/);

    const approved = await linkService.simulateDecision(req.id, 'approve');
    expect(approved.status).toBe('approved');
    expect(approved.student?.firstName).toBe('Ishaan');
    expect((await childrenService.list()).map((k) => k.id)).toContain(NO_MATCH_ID);
    const notes = await notificationsService.list();
    expect(notes[0]!.title).toBe('Link approved by Sunrise Vidyalaya');
  });

  it('shows the reason when the school rejects', async () => {
    await loginAs();
    const req = await linkService.create({
      schoolId: 'ALS-SCH-0003',
      studentId: NO_MATCH_ID,
      relationship: 'Father',
      confirm: true,
    });
    const rejected = await linkService.simulateDecision(req.id, 'reject', 'Guardian not on record');
    expect(rejected.status).toBe('rejected');
    expect(rejected.reason).toBe('Guardian not on record');
    expect(rejected.student).toBeUndefined();
    const notes = await notificationsService.list();
    expect(notes[0]!.detail).toContain('Guardian not on record');
  });

  it('refuses unknown IDs, mismatched IDs and an already-linked child', async () => {
    await loginAs();
    expect((await rejects(linkService.lookup('ALS-SCH-0099', 'ALS-SCH-0099-S001'))).message).toBe(
      'No school with this ID.',
    );
    expect((await rejects(linkService.lookup('ALS-SCH-0001', 'ALS-SCH-0001-S999'))).message).toBe(
      'No student with this ID at that school.',
    );
    expect((await rejects(linkService.lookup('ALS-SCH-0001', 'ALS-SCH-0004-S032'))).code).toBe(
      'STUDENT_NOT_FOUND',
    );
    expect((await rejects(linkService.lookup('ALS-SCH-0001', 'ALS-SCH-0001-S014'))).message).toBe(
      'This child is already linked.',
    );
    expect((await rejects(linkService.lookup('ALS-SCH-001', 'x'))).code).toBe('INVALID_SCHOOL_ID');
  });

  it('cancels a pending request', async () => {
    await loginAs();
    const r = await linkService.cancel('LNK-0014');
    expect(r.status).toBe('cancelled');
  });
});
