import { authService } from '@/modules/auth/service';
import { useSession } from '@/store/session';

export const AARAV = 'ALS-SCH-0001-S014';
export const DIYA = 'ALS-SCH-0004-S032';
export const MATCH_ID = 'ALS-SCH-0001-S020';
export const NO_MATCH_ID = 'ALS-SCH-0003-S007';

export async function loginAs(email = 'lakshmi.n@mail.demo', password = 'Parent@123') {
  const s = await authService.login(email, password);
  useSession.getState().signIn(s.token, s.parent);
  return s;
}

export async function rejects(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    return e as { status: number; code: string; message: string; data: Record<string, unknown> };
  }
  throw new Error('Expected the promise to reject');
}
