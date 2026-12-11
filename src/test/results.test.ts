import { describe, expect, it } from 'vitest';
import { progressService } from '@/modules/progress/service';
import { resultsCsv, resultsService } from '@/modules/results/service';
import { AARAV, loginAs, rejects } from './helpers';

describe('Unpublished results', () => {
  it('never sends hidden marks or drafts to the parent', async () => {
    await loginAs();
    const work = await resultsService.list(AARAV);
    const english = work.find((w) => w.id === 'WRK-0104')!;
    expect(english.status).toBe('awaiting_release');
    expect(english.statusLabel).toBe('Awaiting release');
    expect('marks' in english).toBe(false);
    const raw = JSON.stringify(work);
    expect(raw).not.toMatch(/DRAFT/);
    expect(raw).not.toMatch(/"scored":38/);
    expect(work.find((w) => w.id === 'WRK-0103')!.marks).toEqual({ scored: 42, max: 50 });
  });

  it('refuses the detail of an unpublished result', async () => {
    await loginAs();
    const e = await rejects(resultsService.detail(AARAV, 'WRK-0104'));
    expect(e.status).toBe(409);
    expect(e.message).toBe('This result has not been published yet.');
    const ok = await resultsService.detail(AARAV, 'WRK-0103');
    expect(ok.grade).toBe('A2');
    expect(ok.sections.map((s) => s.scored)).toEqual([18, 14, 10]);
  });

  it('exports only published marks to CSV', async () => {
    await loginAs();
    const csv = resultsCsv(await resultsService.list(AARAV));
    const englishRow = csv.split('\r\n').find((l) => l.startsWith('English term 1 test'))!;
    expect(englishRow).toBe('English term 1 test,English,Exam,5 Dec,Term 1,Awaiting release,,,');
    expect(csv).toContain('Mathematics unit test 2,Mathematics,Native exam,6 Dec,Term 1,Published,42,50,84%');
    expect(csv).not.toContain(',38,');
  });

  it('does not send teacher-only chapter notes', async () => {
    await loginAs();
    expect((await progressService.chapter(AARAV, 'maths', 'c4')).teacherNote).toBeNull();
    expect((await progressService.chapter(AARAV, 'maths', 'c5')).teacherNote?.by).toBe('Ms. Nandhini R');
  });
});
