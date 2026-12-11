/* Mock API (MSW). UI-only enforcement: the real backend must repeat every check here. */
import { delay, http, HttpResponse } from 'msw';
import { flags, otpConfig } from '@/config/flags';
import type {
  AchievementsData,
  AppNotification,
  ChapterDetail,
  DashboardData,
  LinkedChild,
  LinkRequest,
  LiveData,
  LiveHistoryItem,
  OverviewData,
  Parent,
  Preferences,
  PublicCertificate,
  RangeKey,
  Relationship,
  ResultDetail,
  StudentSummary,
  WorkItem,
  WorkStatus,
} from '@/types';
import { maskEmail, maskMobile, pct } from '@/utils/format';
import { nextId, SCHOOL_ID_RE, STUDENT_ID_RE } from '@/utils/ids';
import { db, resetDb, save, type LinkRecord, type ParentRecord, type RequestRecord } from './db';
import {
  DEFAULT_PREFERENCES,
  genericLessons,
  RELATIONSHIPS,
  type StudentRecord,
  type WorkRecord,
} from './seed';

/* ---------- Plumbing ---------- */

class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

const fail = (status: number, code: string, message: string, extra: Record<string, unknown> = {}) =>
  HttpResponse.json({ code, message, ...extra }, { status });

let latencyOverride: number | null = import.meta.env?.MODE === 'test' ? 0 : null;
export function setMockLatency(ms: number | null) {
  latencyOverride = ms;
}

async function latency() {
  const ms = latencyOverride ?? 300 + Math.round(Math.random() * 300);
  if (ms > 0) await delay(ms);
}

type Body = Record<string, unknown>;
interface Ctx {
  request: Request;
  url: URL;
  params: Record<string, string>;
  body: Body;
  parent: ParentRecord;
}
type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

function route(method: Method, path: string, fn: (ctx: Ctx) => unknown, opts: { auth?: boolean } = {}) {
  const auth = opts.auth ?? true;
  return http[method](`*/api${path}`, async ({ request, params }) => {
    await latency();
    if (method === 'get' && request.headers.get('x-mock-error') === '1') {
      return fail(
        500,
        'MOCK_ERROR',
        'Something went wrong while loading this. (Simulated with ?mockError=1)',
      );
    }
    const parent = currentParent(request);
    if (auth && !parent)
      return fail(401, 'UNAUTHENTICATED', 'Your session has expired. Please sign in again.');
    const body = method === 'get' ? {} : ((await request.json().catch(() => ({}))) as Body);
    try {
      const result = await fn({
        request,
        url: new URL(request.url),
        params: params as Record<string, string>,
        body,
        parent: parent as ParentRecord,
      });
      if (result instanceof Response) return result;
      return HttpResponse.json(result ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError) return fail(e.status, e.code, e.message, e.extra);
      throw e;
    }
  });
}

function currentParent(request: Request): ParentRecord | undefined {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return undefined;
  const s = db().sessions.find((x) => x.token === token);
  return s ? db().parents.find((p) => p.id === s.parentId) : undefined;
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const todayLabel = () => {
  const d = new Date();
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};
const nowLabel = () => {
  const d = new Date();
  return `${todayLabel()}, ${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`;
};

/* ---------- Lookups and access checks ---------- */

function school(id: string) {
  return db().schools.find((s) => s.id === id);
}
function student(id: string) {
  return db().students.find((s) => s.id === id);
}
function activeLink(parentId: string, studentId: string) {
  return db().links.find((l) => l.parentId === parentId && l.studentId === studentId && l.active);
}

/** Every child-scoped request goes through here: 403 unless the child is in the parent's verified links. */
function requireLinked(parent: ParentRecord, studentId: string): StudentRecord {
  const s = student(studentId);
  if (!s || !activeLink(parent.id, studentId)) {
    throw new HttpError(403, 'NOT_LINKED', 'You do not have access to this child.');
  }
  return s;
}

/* ---------- Serializers (what the parent is allowed to receive) ---------- */

function publicParent(p: ParentRecord): Parent {
  const { password: _pw, linkLockedUntil: _lock, ...rest } = p;
  return rest;
}

function summary(s: StudentRecord): StudentSummary {
  const sc = school(s.schoolId)!;
  return {
    id: s.id,
    firstName: s.firstName,
    lastName: s.lastName,
    fullName: `${s.firstName} ${s.lastName}`,
    schoolId: s.schoolId,
    schoolName: sc.name,
    schoolShortName: sc.shortName,
    classLabel: s.classLabel,
    band: s.band,
    avatarColor: s.avatarColor,
    lastActive: s.lastActive,
  };
}

function linkedChild(l: LinkRecord): LinkedChild {
  const s = student(l.studentId)!;
  const sc = school(s.schoolId)!;
  return {
    ...summary(s),
    linkedAt: l.linkedAt,
    method: l.method,
    relationship: l.relationship,
    requestId: l.requestId,
    schoolContactEmail: sc.contactEmail,
    packageName: sc.packageName,
    validUntil: sc.validUntil,
  };
}

function childrenOf(parent: ParentRecord): LinkedChild[] {
  return db()
    .links.filter((l) => l.parentId === parent.id && l.active)
    .map(linkedChild);
}

function matchedContact(parent: ParentRecord, s: StudentRecord) {
  return s.guardianContacts.find(
    (g) =>
      (parent.mobileVerified && g.mobile === parent.mobile) ||
      (parent.emailVerified && g.email === parent.email),
  );
}

function requestView(r: RequestRecord, parent: ParentRecord): LinkRequest {
  const s = student(r.studentId);
  const view: LinkRequest = {
    id: r.id,
    schoolId: r.schoolId,
    schoolName: school(r.schoolId)?.name ?? r.schoolId,
    studentId: r.studentId,
    relationship: r.relationship,
    status: r.status,
    method: r.method,
    createdAt: r.createdAt,
    decidedAt: r.decidedAt,
    reason: r.reason,
  };
  if (r.status === 'verifying' && s) {
    const g = matchedContact(parent, s);
    view.attemptsLeft = r.attemptsLeft;
    view.otpExpiresAt = r.otpExpiresAt;
    view.maskedParentMobile = maskMobile(parent.mobile);
    view.maskedSchoolContact = g
      ? g.mobile === parent.mobile
        ? maskMobile(g.mobile)
        : maskEmail(g.email)
      : undefined;
  }
  // The child's name is only released once the link is verified or approved.
  if ((r.status === 'verified' || r.status === 'approved') && s) view.student = summary(s);
  return view;
}

const STATUS_LABEL: Record<WorkStatus, string> = {
  overdue: 'Overdue',
  due: 'Not submitted',
  submitted: 'Submitted · being marked',
  awaiting_release: 'Awaiting release',
  graded: 'Graded',
  published: 'Published',
  upcoming: 'Scheduled',
};

const isReleased = (w: WorkRecord) => w.status === 'published' || w.status === 'graded';

/** Unpublished marks and drafts never leave the server. */
export function workItem(w: WorkRecord): WorkItem {
  const item: WorkItem = {
    id: w.id,
    title: w.title,
    subject: w.subject,
    subjectId: w.subjectId,
    type: w.type,
    typeLabel: w.typeLabel,
    dateLabel: w.dateLabel,
    dateISO: w.dateISO,
    term: w.term,
    status: w.status,
    statusLabel:
      w.status === 'due' && w.dateLabel.startsWith('Due') ? STATUS_LABEL.due : STATUS_LABEL[w.status],
  };
  if (isReleased(w) && w.marks) item.marks = { ...w.marks };
  return item;
}

function toMin(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  return h! * 60 + m!;
}
function clock(hhmm: string | null) {
  if (!hhmm) return null;
  const t = toMin(hhmm);
  const h = Math.floor(t / 60);
  const m = t % 60;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

function liveHistory(s: StudentRecord): LiveHistoryItem[] {
  return s.live.history.map((h) => {
    const late = h.joined ? toMin(h.joined) - toMin(h.start) : null;
    return {
      id: h.id,
      title: h.title,
      subject: h.subject,
      dateLabel: h.dateLabel,
      joinedLabel: clock(h.joined),
      leftLabel: clock(h.left),
      minutesInClass: h.joined && h.left ? toMin(h.left) - toMin(h.joined) : null,
      durationMin: h.durationMin,
      participation: !h.joined ? 'not_joined' : late! > flags.lateJoinMinutes ? 'late' : 'joined',
      minutesLate: late,
      recording: h.recording,
    };
  });
}

function visibleNotifications(parent: ParentRecord) {
  return db()
    .notifications.filter(
      (n) => n.parentId === parent.id && (n.studentId === null || activeLink(parent.id, n.studentId)),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function notify(parentId: string, n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) {
  const d = db();
  d.notifications.push({
    ...n,
    id: nextId(
      'NTF-',
      d.notifications.map((x) => x.id),
    ),
    parentId,
    createdAt: new Date().toISOString(),
    read: false,
  });
}

function audit(entry: {
  actor: string;
  action: string;
  studentId: string;
  requestId: string;
  method: string;
}) {
  const d = db();
  d.audit.push({
    id: nextId(
      'AUD-',
      d.audit.map((a) => a.id),
    ),
    at: nowLabel(),
    ...entry,
  });
}

function ownRequest(parent: ParentRecord, id: string) {
  const r = db().requests.find((x) => x.id === id && x.parentId === parent.id);
  if (!r) throw new HttpError(404, 'REQUEST_NOT_FOUND', 'We could not find this link request.');
  return r;
}

function checkLinkLock(parent: ParentRecord) {
  if (parent.linkLockedUntil && parent.linkLockedUntil > Date.now()) {
    const until = new Date(parent.linkLockedUntil).toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    });
    throw new HttpError(
      423,
      'LINK_LOCKED',
      `Linking is locked for ${otpConfig.linkLockMinutes} minutes after ${otpConfig.maxLinkAttempts} wrong codes. Try again after ${until}.`,
      { lockedUntil: parent.linkLockedUntil },
    );
  }
}

/** Shared by lookup and create. Never returns the child's name. */
function validateLinkTarget(parent: ParentRecord, schoolId: string, studentId: string) {
  checkLinkLock(parent);
  if (!SCHOOL_ID_RE.test(schoolId))
    throw new HttpError(400, 'INVALID_SCHOOL_ID', 'Use the format ALS-SCH-0000.');
  if (!STUDENT_ID_RE.test(studentId))
    throw new HttpError(400, 'INVALID_STUDENT_ID', 'Use the format ALS-SCH-0000-S000.');
  const sc = school(schoolId);
  if (!sc) throw new HttpError(404, 'SCHOOL_NOT_FOUND', 'No school with this ID.');
  const s = student(studentId);
  if (!s || s.schoolId !== schoolId || !studentId.startsWith(schoolId))
    throw new HttpError(404, 'STUDENT_NOT_FOUND', 'No student with this ID at that school.');
  if (activeLink(parent.id, studentId))
    throw new HttpError(409, 'ALREADY_LINKED', 'This child is already linked.');
  const open = db().requests.find(
    (r) =>
      r.parentId === parent.id &&
      r.studentId === studentId &&
      (r.status === 'pending' || r.status === 'verifying'),
  );
  if (open)
    throw new HttpError(
      409,
      'REQUEST_OPEN',
      `You already have an open request for this child (${open.id}). Check My children.`,
      { requestId: open.id, status: open.status },
    );
  return { sc, s };
}

function removeLink(parent: ParentRecord, studentId: string, by: 'parent' | 'school') {
  const link = activeLink(parent.id, studentId);
  if (!link) throw new HttpError(403, 'NOT_LINKED', 'You do not have access to this child.');
  const s = student(studentId)!;
  const sc = school(s.schoolId)!;
  link.active = false;
  const req = db().requests.find((r) => r.id === link.requestId);
  if (req) {
    req.status = 'removed';
    req.decidedAt = todayLabel();
    req.reason = by === 'parent' ? 'Removed by you' : `Removed by ${sc.name}`;
  }
  notify(parent.id, {
    studentId: null,
    category: 'account',
    title:
      by === 'parent'
        ? `You removed the link to ${s.firstName} ${s.lastName}`
        : `${sc.name} removed your link to ${s.firstName} ${s.lastName}`,
    detail: 'Re-linking needs a new request. The child’s school records are not affected.',
    to: '/parent/children',
  });
  audit({
    actor: by === 'parent' ? `${parent.fullName} (parent)` : `School admin, ${sc.name} (simulated)`,
    action: by === 'parent' ? 'Link removed by parent' : 'Link revoked by school',
    studentId,
    requestId: link.requestId,
    method: link.method === 'guardian_match' ? 'Guardian contact match' : 'School approval',
  });
  save();
}

function createSession(parent: ParentRecord) {
  const token = `tok_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  db().sessions.push({ token, parentId: parent.id, createdAt: new Date().toISOString() });
  save();
  return token;
}

function nextRoute(parent: ParentRecord) {
  if (!parent.emailVerified || !parent.mobileVerified) return '/parent/verify';
  if (childrenOf(parent).length === 0) return '/parent/link';
  return '/parent';
}

const PASSWORD_RE = /^(?=.*\d)(?=.*[A-Z]).{8,}$/;

/* ---------- Handlers ---------- */

export const handlers = [
  /* Auth */
  route(
    'post',
    '/auth/login',
    ({ body }) => {
      const email = str(body.email).toLowerCase();
      const password = str(body.password);
      const d = db();
      const attempts = (d.loginAttempts[email] ??= { failures: 0 });
      if (attempts.lockedUntil && attempts.lockedUntil > Date.now()) {
        throw new HttpError(
          423,
          'LOGIN_LOCKED',
          `Too many attempts. Sign-in is locked for ${otpConfig.loginLockMinutes} minutes (simulated).`,
        );
      }
      const parent = d.parents.find((p) => p.email.toLowerCase() === email);
      if (!parent || parent.password !== password) {
        attempts.failures += 1;
        if (attempts.failures >= otpConfig.maxLoginFailures) {
          attempts.lockedUntil = Date.now() + otpConfig.loginLockMinutes * 60000;
          attempts.failures = 0;
          save();
          throw new HttpError(
            423,
            'LOGIN_LOCKED',
            `Too many attempts. Sign-in is locked for ${otpConfig.loginLockMinutes} minutes (simulated).`,
          );
        }
        save();
        const left = otpConfig.maxLoginFailures - attempts.failures;
        throw new HttpError(
          401,
          'BAD_CREDENTIALS',
          `Email or password is incorrect. ${left} attempt${left === 1 ? '' : 's'} left.`,
        );
      }
      delete d.loginAttempts[email];
      const token = createSession(parent);
      return { token, parent: publicParent(parent), next: nextRoute(parent) };
    },
    { auth: false },
  ),

  route(
    'post',
    '/auth/register',
    ({ body }) => {
      const d = db();
      const fullName = str(body.fullName);
      const email = str(body.email).toLowerCase();
      const mobile = str(body.mobile).replace(/\D/g, '');
      const password = str(body.password);
      if (fullName.length < 2) throw new HttpError(400, 'INVALID', 'Enter your full name.');
      if (!/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, 'INVALID', 'Enter a valid email.');
      if (!/^\d{10}$/.test(mobile)) throw new HttpError(400, 'INVALID', 'Enter a 10-digit mobile number.');
      if (!PASSWORD_RE.test(password))
        throw new HttpError(400, 'INVALID', 'Password does not meet the rules.');
      if (body.consent !== true) throw new HttpError(400, 'INVALID', 'Please accept the terms to continue.');
      if (d.parents.some((p) => p.email.toLowerCase() === email))
        throw new HttpError(
          409,
          'EMAIL_EXISTS',
          'An account with this email already exists. Sign in instead.',
        );
      const parent: ParentRecord = {
        id: nextId(
          'PAR-',
          d.parents.map((p) => p.id),
        ),
        fullName,
        email,
        mobile,
        password,
        emailVerified: false,
        mobileVerified: false,
        language: 'English',
        consent: { version: 'v1.2', acceptedAt: todayLabel() },
        twoStep: false,
        createdAt: new Date().toISOString(),
      };
      d.parents.push(parent);
      d.preferences[parent.id] = structuredClone(DEFAULT_PREFERENCES);
      const token = createSession(parent);
      return { token, parent: publicParent(parent), next: '/parent/verify' };
    },
    { auth: false },
  ),

  route('post', '/auth/forgot', () => ({ ok: true }), { auth: false }),

  route('post', '/auth/logout', ({ request }) => {
    const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
    const d = db();
    d.sessions = d.sessions.filter((s) => s.token !== token);
    save();
    return { ok: true };
  }),

  route(
    'post',
    '/demo/reset',
    () => {
      resetDb();
      return { ok: true };
    },
    { auth: false },
  ),

  /* Me */
  route('get', '/me', ({ parent }) => ({ parent: publicParent(parent), next: nextRoute(parent) })),

  route('patch', '/me', ({ parent, body }) => {
    const name = str(body.fullName);
    if (name.length < 2) throw new HttpError(400, 'INVALID', 'Enter your full name.');
    parent.fullName = name;
    if (['English', 'Tamil', 'Hindi'].includes(str(body.language)))
      parent.language = body.language as Parent['language'];
    if (typeof body.photoUrl === 'string') parent.photoUrl = body.photoUrl || undefined;
    save();
    return { parent: publicParent(parent) };
  }),

  route('post', '/me/verify-email', ({ parent }) => {
    parent.emailVerified = true;
    save();
    return { parent: publicParent(parent) };
  }),

  route('post', '/me/mobile-otp', ({ parent }) => {
    const d = db();
    const cur = d.mobileOtp[parent.id];
    if (cur && cur.resendAt > Date.now())
      throw new HttpError(429, 'TOO_SOON', 'Please wait before asking for a new code.', {
        resendAt: cur.resendAt,
      });
    const otp = {
      expiresAt: Date.now() + otpConfig.expirySeconds * 1000,
      resendAt: Date.now() + otpConfig.resendSeconds * 1000,
    };
    d.mobileOtp[parent.id] = otp;
    save();
    return otp;
  }),

  route('post', '/me/verify-mobile', ({ parent, body }) => {
    const code = str(body.code);
    if (!/^\d{6}$/.test(code)) throw new HttpError(400, 'INVALID_CODE', 'Enter the 6-digit code.');
    const otp = db().mobileOtp[parent.id];
    if (!otp || otp.expiresAt < Date.now())
      throw new HttpError(410, 'CODE_EXPIRED', 'This code has expired. Send a new code.');
    parent.mobileVerified = true;
    delete db().mobileOtp[parent.id];
    save();
    return { parent: publicParent(parent), next: nextRoute(parent) };
  }),

  route('post', '/me/contact', ({ parent, body }) => {
    const field = str(body.field);
    const value = str(body.value);
    if (!/^\d{6}$/.test(str(body.code))) throw new HttpError(400, 'INVALID_CODE', 'Enter the 6-digit code.');
    if (field === 'email') {
      const email = value.toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, 'INVALID', 'Enter a valid email.');
      if (db().parents.some((p) => p.id !== parent.id && p.email.toLowerCase() === email))
        throw new HttpError(409, 'EMAIL_EXISTS', 'Another account uses this email.');
      parent.email = email;
      parent.emailVerified = true;
    } else if (field === 'mobile') {
      const mobile = value.replace(/\D/g, '');
      if (!/^\d{10}$/.test(mobile)) throw new HttpError(400, 'INVALID', 'Enter a 10-digit mobile number.');
      parent.mobile = mobile;
      parent.mobileVerified = true;
    } else throw new HttpError(400, 'INVALID', 'Unknown field.');
    save();
    return { parent: publicParent(parent) };
  }),

  route('post', '/me/password', ({ parent, body }) => {
    if (str(body.current) !== parent.password)
      throw new HttpError(400, 'WRONG_PASSWORD', 'Your current password is not right.');
    if (!PASSWORD_RE.test(str(body.next)))
      throw new HttpError(400, 'INVALID', 'New password does not meet the rules.');
    parent.password = str(body.next);
    save();
    return { ok: true };
  }),

  route('patch', '/me/two-step', ({ parent, body }) => {
    parent.twoStep = body.enabled === true;
    save();
    return { parent: publicParent(parent) };
  }),

  route('get', '/me/sessions', ({ parent }) => [
    {
      id: 'current',
      device: 'This browser',
      location: 'Chennai, IN',
      lastActive: 'Active now',
      current: true,
    },
    ...(db().devices[parent.id] ?? []),
  ]),

  route('delete', '/me/sessions/:id', ({ parent, params }) => {
    const d = db();
    d.devices[parent.id] = (d.devices[parent.id] ?? []).filter((s) => s.id !== params.id);
    save();
    return { ok: true };
  }),

  route('get', '/me/export', ({ parent }) => {
    const d = db();
    return {
      exportedAt: new Date().toISOString(),
      note: 'Demo export of your own mock data. Children’s learning records belong to their school.',
      account: publicParent(parent),
      linkedChildren: childrenOf(parent).map((c) => ({
        studentId: c.id,
        name: c.fullName,
        school: c.schoolName,
        linkedAt: c.linkedAt,
        method: c.method,
        relationship: c.relationship,
      })),
      linkRequests: d.requests.filter((r) => r.parentId === parent.id).map((r) => requestView(r, parent)),
      notificationPreferences: d.preferences[parent.id],
      notifications: d.notifications
        .filter((n) => n.parentId === parent.id)
        .map(({ id, title, detail, createdAt, read }) => ({ id, title, detail, createdAt, read })),
    };
  }),

  route('post', '/me/delete', ({ parent, body }) => {
    if (str(body.confirm) !== 'DELETE') throw new HttpError(400, 'CONFIRM', 'Type DELETE to confirm.');
    const d = db();
    d.links
      .filter((l) => l.parentId === parent.id && l.active)
      .forEach((l) => {
        l.active = false;
        audit({
          actor: `${parent.fullName} (parent)`,
          action: 'Link removed (account deleted)',
          studentId: l.studentId,
          requestId: l.requestId,
          method: '—',
        });
      });
    d.parents = d.parents.filter((p) => p.id !== parent.id);
    d.sessions = d.sessions.filter((s) => s.parentId !== parent.id);
    d.requests = d.requests.filter((r) => r.parentId !== parent.id);
    d.notifications = d.notifications.filter((n) => n.parentId !== parent.id);
    save();
    return { ok: true };
  }),

  /* Children and links */
  route('get', '/children', ({ parent }) => childrenOf(parent)),

  route('get', '/link-requests', ({ parent }) =>
    db()
      .requests.filter((r) => r.parentId === parent.id)
      .sort((a, b) => b.id.localeCompare(a.id))
      .map((r) => requestView(r, parent)),
  ),

  route('get', '/audit', ({ parent }) => {
    const ids = new Set(
      db()
        .requests.filter((r) => r.parentId === parent.id)
        .map((r) => r.id),
    );
    db()
      .links.filter((l) => l.parentId === parent.id)
      .forEach((l) => ids.add(l.requestId));
    return db()
      .audit.filter((a) => ids.has(a.requestId))
      .slice()
      .reverse();
  }),

  route('post', '/link/lookup', ({ parent, body }) => {
    const { sc } = validateLinkTarget(
      parent,
      str(body.schoolId).toUpperCase(),
      str(body.studentId).toUpperCase(),
    );
    return { school: { id: sc.id, name: sc.name, city: sc.city }, studentFound: true };
  }),

  route('post', '/link-requests', ({ parent, body }) => {
    const schoolId = str(body.schoolId).toUpperCase();
    const studentId = str(body.studentId).toUpperCase();
    const relationship = str(body.relationship) as Relationship;
    const { s } = validateLinkTarget(parent, schoolId, studentId);
    if (!RELATIONSHIPS.includes(relationship))
      throw new HttpError(400, 'INVALID', 'Choose your relationship to the child.');
    if (body.confirm !== true)
      throw new HttpError(400, 'INVALID', 'Please confirm you are the parent or guardian.');
    const d = db();
    const match = matchedContact(parent, s);
    const r: RequestRecord = {
      id: nextId(
        'LNK-',
        d.requests.map((x) => x.id),
      ),
      parentId: parent.id,
      schoolId,
      studentId,
      relationship,
      status: match ? 'verifying' : 'pending',
      method: match ? 'guardian_match' : 'school_approval',
      createdAt: todayLabel(),
      attemptsLeft: otpConfig.maxLinkAttempts,
      ...(match
        ? { otpCode: otpConfig.demoLinkCode, otpExpiresAt: Date.now() + otpConfig.expirySeconds * 1000 }
        : {}),
    };
    d.requests.push(r);
    audit({
      actor: `${parent.fullName} (parent)`,
      action: 'Link requested',
      studentId,
      requestId: r.id,
      method: match ? 'Guardian contact match, OTP sent (simulated)' : 'School approval (no contact match)',
    });
    save();
    return requestView(r, parent);
  }),

  route('get', '/link-requests/:id', ({ parent, params }) =>
    requestView(ownRequest(parent, params.id!), parent),
  ),

  route('post', '/link-requests/:id/resend', ({ parent, params }) => {
    const r = ownRequest(parent, params.id!);
    if (r.status !== 'verifying')
      throw new HttpError(409, 'NOT_VERIFYING', 'This request is no longer waiting for a code.');
    r.otpExpiresAt = Date.now() + otpConfig.expirySeconds * 1000;
    save();
    return requestView(r, parent);
  }),

  route('post', '/link-requests/:id/verify', ({ parent, params, body }) => {
    const r = ownRequest(parent, params.id!);
    if (r.status !== 'verifying')
      throw new HttpError(409, 'NOT_VERIFYING', 'This request is no longer waiting for a code.');
    checkLinkLock(parent);
    if (!r.otpExpiresAt || r.otpExpiresAt < Date.now())
      throw new HttpError(410, 'CODE_EXPIRED', 'This code has expired. Send a new code.');
    if (str(body.code) !== r.otpCode) {
      r.attemptsLeft -= 1;
      if (r.attemptsLeft <= 0) {
        r.status = 'expired';
        r.decidedAt = todayLabel();
        r.reason = `${otpConfig.maxLinkAttempts} wrong codes. The request expired.`;
        parent.linkLockedUntil = Date.now() + otpConfig.linkLockMinutes * 60000;
        audit({
          actor: `${parent.fullName} (parent)`,
          action: 'Request expired',
          studentId: r.studentId,
          requestId: r.id,
          method: `${otpConfig.maxLinkAttempts} wrong codes, linking locked ${otpConfig.linkLockMinutes} min`,
        });
        save();
        throw new HttpError(
          423,
          'LINK_LOCKED',
          `Too many wrong codes. This request has expired and linking is locked for ${otpConfig.linkLockMinutes} minutes.`,
          { attemptsLeft: 0 },
        );
      }
      save();
      throw new HttpError(
        400,
        'WRONG_CODE',
        `That code is not right. ${r.attemptsLeft} attempt${r.attemptsLeft === 1 ? '' : 's'} left.`,
        { attemptsLeft: r.attemptsLeft },
      );
    }
    r.status = 'verified';
    r.decidedAt = todayLabel();
    delete r.otpCode;
    db().links.push({
      parentId: parent.id,
      studentId: r.studentId,
      requestId: r.id,
      method: 'guardian_match',
      relationship: r.relationship,
      linkedAt: todayLabel(),
      active: true,
    });
    const s = student(r.studentId)!;
    notify(parent.id, {
      studentId: r.studentId,
      category: 'account',
      title: `${s.firstName} is now linked`,
      detail: `${school(s.schoolId)!.name} · ${s.classLabel} · verified by guardian contact`,
      to: `/parent/c/${s.id}`,
    });
    audit({
      actor: `${parent.fullName} (parent)`,
      action: 'Link verified',
      studentId: r.studentId,
      requestId: r.id,
      method: 'Guardian contact match + OTP',
    });
    save();
    return requestView(r, parent);
  }),

  route('post', '/link-requests/:id/cancel', ({ parent, params }) => {
    const r = ownRequest(parent, params.id!);
    if (r.status !== 'pending' && r.status !== 'verifying')
      throw new HttpError(409, 'NOT_OPEN', 'Only open requests can be cancelled.');
    r.status = 'cancelled';
    r.decidedAt = todayLabel();
    r.reason = 'Cancelled by you';
    audit({
      actor: `${parent.fullName} (parent)`,
      action: 'Request cancelled',
      studentId: r.studentId,
      requestId: r.id,
      method: '—',
    });
    save();
    return requestView(r, parent);
  }),

  /** Demo panel: stands in for the School Admin's parent-links queue. */
  route('post', '/link-requests/:id/simulate', ({ parent, params, body }) => {
    const r = ownRequest(parent, params.id!);
    if (r.status !== 'pending')
      throw new HttpError(409, 'NOT_PENDING', 'Only requests waiting for the school can be decided.');
    const sc = school(r.schoolId)!;
    const s = student(r.studentId)!;
    if (body.decision === 'approve') {
      r.status = 'approved';
      r.decidedAt = todayLabel();
      db().links.push({
        parentId: parent.id,
        studentId: r.studentId,
        requestId: r.id,
        method: 'school_approval',
        relationship: r.relationship,
        linkedAt: todayLabel(),
        active: true,
      });
      notify(parent.id, {
        studentId: null,
        category: 'account',
        title: `Link approved by ${sc.name}`,
        detail: `You can now follow ${s.firstName} ${s.lastName} (${s.classLabel}).`,
        to: `/parent/c/${s.id}`,
      });
      audit({
        actor: `School admin, ${sc.name} (simulated)`,
        action: 'Link approved',
        studentId: s.id,
        requestId: r.id,
        method: 'School approval',
      });
    } else if (body.decision === 'reject') {
      const reason = str(body.reason);
      if (reason.length < 3) throw new HttpError(400, 'INVALID', 'Give a reason for the rejection.');
      r.status = 'rejected';
      r.decidedAt = todayLabel();
      r.reason = reason;
      notify(parent.id, {
        studentId: null,
        category: 'account',
        title: `Link request rejected by ${sc.name}`,
        detail: `${r.id}: ${reason}`,
        to: '/parent/children',
      });
      audit({
        actor: `School admin, ${sc.name} (simulated)`,
        action: 'Link rejected',
        studentId: s.id,
        requestId: r.id,
        method: `Reason: ${reason}`,
      });
    } else throw new HttpError(400, 'INVALID', 'Unknown decision.');
    save();
    return requestView(r, parent);
  }),

  route('post', '/children/:sid/remove', ({ parent, params, body }) => {
    if (str(body.confirm) !== 'REMOVE') throw new HttpError(400, 'CONFIRM', 'Type REMOVE to confirm.');
    removeLink(parent, params.sid!, 'parent');
    return { ok: true };
  }),

  route('post', '/demo/revoke/:sid', ({ parent, params }) => {
    removeLink(parent, params.sid!, 'school');
    return { ok: true };
  }),

  /* Overview */
  route('get', '/overview', ({ parent }): OverviewData => {
    const kids = childrenOf(parent);
    const cards = kids.map((child) => {
      const s = student(child.id)!;
      const due = s.work.filter((w) => w.dueThisWeek);
      const released = s.work.filter(isReleased).sort((a, b) => b.dateISO.localeCompare(a.dateISO));
      const awaiting = s.work.filter((w) => w.status === 'awaiting_release');
      const quizAvg = s.subjects.filter((x) => x.avgQuiz !== null);
      const items: OverviewData['children'][number]['items'] = [];
      due
        .filter((w) => w.status === 'overdue' || w.status === 'due')
        .forEach((w) =>
          items.push({
            id: w.id,
            kind: 'due',
            title: w.title,
            detail: `${w.subject} · ${w.status === 'overdue' ? `overdue (${w.dateLabel.toLowerCase()})` : w.dateLabel.toLowerCase()}`,
            to: `/parent/c/${s.id}/results?status=due`,
          }),
        );
      const live = s.live.upcoming.find((l) => l.isToday);
      if (live)
        items.push({
          id: live.id,
          kind: 'live',
          title: live.title,
          detail: `Live today · ${live.timeLabel}`,
          to: `/parent/c/${s.id}/live`,
        });
      if (released[0])
        items.push({
          id: released[0].id,
          kind: 'result',
          title: released[0].title,
          detail: `Result · ${released[0].marks!.scored}/${released[0].marks!.max}`,
          to: `/parent/c/${s.id}/results/${released[0].id}`,
        });
      if (awaiting[0])
        items.push({
          id: awaiting[0].id,
          kind: 'awaiting',
          title: awaiting[0].title,
          detail: 'Marked · awaiting release',
          to: `/parent/c/${s.id}/results`,
        });
      due
        .filter((w) => w.status === 'submitted')
        .forEach((w) =>
          items.push({
            id: w.id,
            kind: 'due',
            title: w.title,
            detail: `${w.subject} · submitted`,
            to: `/parent/c/${s.id}/results`,
          }),
        );
      const wk = s.activity.week;
      return {
        child,
        stats: {
          lessonsWeek: wk.lessonsCompleted,
          due: due.length,
          avgQuiz: quizAvg.length
            ? `${Math.round(quizAvg.reduce((a, x) => a + (x.avgQuiz ?? 0), 0) / quizAvg.length)}%`
            : '—',
          liveJoined: `${wk.liveJoined}/${wk.liveTotal}`,
        },
        items: items.slice(0, 3),
      };
    });
    const firstWith = (pred: (s: StudentRecord) => boolean) => kids.find((k) => pred(student(k.id)!));
    const dueCount = kids.reduce((a, k) => a + student(k.id)!.work.filter((w) => w.dueThisWeek).length, 0);
    const isNew = (w: WorkRecord) => isReleased(w) && w.dateISO >= '2026-12-04';
    const newResults = kids.reduce((a, k) => a + student(k.id)!.work.filter(isNew).length, 0);
    const liveToday = kids.reduce(
      (a, k) => a + student(k.id)!.live.upcoming.filter((l) => l.isToday).length,
      0,
    );
    const dueKid = firstWith((s) => s.work.some((w) => w.dueThisWeek));
    const resKid = firstWith((s) => s.work.some(isNew));
    const liveKid = firstWith((s) => s.live.upcoming.some((l) => l.isToday));
    return {
      kpis: {
        dueThisWeek: {
          count: dueCount,
          to: dueKid ? `/parent/c/${dueKid.id}/results?status=due` : '/parent',
        },
        newResults: {
          count: newResults,
          to: resKid ? `/parent/c/${resKid.id}/results?status=published` : '/parent',
        },
        liveToday: { count: liveToday, to: liveKid ? `/parent/c/${liveKid.id}/live` : '/parent' },
        unreadNotices: {
          count: visibleNotifications(parent).filter((n) => !n.read).length,
          to: '/parent/notifications?tab=unread',
        },
      },
      children: cards,
      schoolCount: new Set(kids.map((k) => k.schoolId)).size,
    };
  }),

  /* Child-scoped */
  route('get', '/students/:sid/dashboard', ({ parent, params, url }): DashboardData => {
    const s = requireLinked(parent, params.sid!);
    const range = (
      ['week', 'last', 'term'].includes(url.searchParams.get('range') ?? '')
        ? url.searchParams.get('range')
        : 'week'
    ) as RangeKey;
    const act = s.activity[range];
    const total = act.minutes.reduce((a, m) => a + m.minutes, 0);
    const peak = act.minutes.reduce((a, m) => (m.minutes > a.minutes ? m : a), act.minutes[0]!);
    const dueRecords =
      range === 'last' ? s.work.filter((w) => w.dueLastWeek) : s.work.filter((w) => w.dueThisWeek);
    const upcoming = s.work.filter((w) => w.status === 'upcoming');
    const released = s.work
      .filter(isReleased)
      .filter((w) => (range === 'last' ? w.dateISO <= '2026-12-07' : true))
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
    const latest = released[0];
    return {
      student: summary(s),
      range,
      kpis: {
        lessonsCompleted: act.lessonsCompleted,
        lessonsNote: act.lessonsNote,
        dueCount: dueRecords.length,
        overdueCount: dueRecords.filter((w) => w.status === 'overdue').length,
        latestResult: latest
          ? {
              workId: latest.id,
              title: latest.title,
              percent: pct(latest.marks!.scored, latest.marks!.max),
              marks: `${latest.marks!.scored}/${latest.marks!.max}`,
            }
          : null,
        liveJoined: act.liveJoined,
        liveTotal: act.liveTotal,
      },
      minutes: act.minutes,
      minutesCaption:
        range === 'term'
          ? `Average minutes per day by month. Highest in ${peak.label} (${peak.minutes} min a day).`
          : `${total} minutes in total. Most on ${peak.label} (${peak.minutes} min).`,
      subjects: s.subjects,
      due: [...dueRecords, ...upcoming].map(workItem),
      latestResults: released.slice(0, 3).map(workItem),
      nextLive: s.live.upcoming[0] ?? null,
      achievements: {
        xp: s.achievements.xp,
        level: s.achievements.level,
        levelName: s.achievements.levelName,
        streak: s.achievements.streak,
        badgesEarned: s.achievements.badges.filter((b) => b.earned).length,
      },
    };
  }),

  route('get', '/students/:sid/progress', ({ parent, params }) => {
    const s = requireLinked(parent, params.sid!);
    return { student: summary(s), subjects: s.subjects, chapters: s.chapters };
  }),

  route('get', '/students/:sid/progress/:subjectId/:chapterId', ({ parent, params }): ChapterDetail => {
    const s = requireLinked(parent, params.sid!);
    const subject = s.subjects.find((x) => x.id === params.subjectId);
    const key = `${params.subjectId}-${params.chapterId}`;
    const chapter = s.chapters.find((c) => c.id === key);
    if (!subject || !chapter) throw new HttpError(404, 'NOT_FOUND', 'We could not find this chapter.');
    const detail = s.chapterDetails[key];
    const note = detail?.teacherNote;
    return {
      subject,
      chapter,
      lessons: detail?.lessons ?? genericLessons(chapter),
      timeSpent: detail?.timeSpent ?? {
        minutes: Math.round(chapter.percent * 0.6),
        targetMinutes: 60,
        sessions: Math.max(0, Math.round(chapter.percent / 25)),
        lastOpened: chapter.percent > 0 ? 'This week' : 'Not opened yet',
      },
      // Teacher-only notes never leave the server.
      teacherNote:
        flags.teacherParentNotes && note && note.visibility === 'parents'
          ? { text: note.text, by: note.by, date: note.date }
          : null,
    };
  }),

  route('get', '/students/:sid/work', ({ parent, params }) => {
    const s = requireLinked(parent, params.sid!);
    return s.work
      .slice()
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO))
      .map(workItem);
  }),

  route('get', '/students/:sid/work/:workId', ({ parent, params }): ResultDetail => {
    const s = requireLinked(parent, params.sid!);
    const w = s.work.find((x) => x.id === params.workId);
    if (!w) throw new HttpError(404, 'NOT_FOUND', 'We could not find this piece of work.');
    if (!isReleased(w) || !w.marks || !w.detail)
      throw new HttpError(409, 'NOT_PUBLISHED', 'This result has not been published yet.');
    return {
      work: { ...workItem(w), marks: { ...w.marks } },
      percent: pct(w.marks.scored, w.marks.max),
      grade: w.detail.grade,
      classAverage: w.detail.classAverage,
      timeTakenMin: w.detail.timeTakenMin,
      attempt: w.detail.attempt,
      publishedOn: w.detail.publishedOn,
      sections: w.detail.sections,
      practise: w.detail.practise,
      strengths: w.detail.strengths,
      feedback: w.detail.feedback,
    };
  }),

  route('get', '/students/:sid/live', ({ parent, params }): LiveData => {
    const s = requireLinked(parent, params.sid!);
    return {
      upcoming: s.live.upcoming,
      history: liveHistory(s),
      term: s.live.term,
      lateThresholdMin: flags.lateJoinMinutes,
    };
  }),

  route('get', '/students/:sid/achievements', ({ parent, params }): AchievementsData => {
    const s = requireLinked(parent, params.sid!);
    return {
      ...s.achievements,
      certificates: db()
        .certificates.filter((c) => c.studentId === s.id)
        .map((c) => ({
          id: c.id,
          course: c.course,
          issuedOn: c.issuedOn,
          status: c.status,
          studentName: `${s.firstName} ${s.lastName}`,
        })),
    };
  }),

  /* Notifications */
  route('get', '/notifications', ({ parent }): AppNotification[] =>
    visibleNotifications(parent).map((n) => ({
      id: n.id,
      studentId: n.studentId,
      category: n.category,
      title: n.title,
      detail: n.detail,
      createdAt: n.createdAt,
      read: n.read,
      to: n.to,
    })),
  ),

  route('post', '/notifications/read-all', ({ parent }) => {
    visibleNotifications(parent).forEach((n) => (n.read = true));
    save();
    return { ok: true };
  }),

  route('post', '/notifications/:id/read', ({ parent, params }) => {
    const n = db().notifications.find((x) => x.id === params.id && x.parentId === parent.id);
    if (!n) throw new HttpError(404, 'NOT_FOUND', 'Notification not found.');
    n.read = true;
    save();
    return { ok: true };
  }),

  /* Preferences */
  route(
    'get',
    '/preferences',
    ({ parent }): Preferences => db().preferences[parent.id] ?? structuredClone(DEFAULT_PREFERENCES),
  ),

  route('put', '/preferences', ({ parent, body }): Preferences => {
    const prefs = body as unknown as Preferences;
    if (!prefs?.matrix || !prefs.quietHours) throw new HttpError(400, 'INVALID', 'Invalid preferences.');
    // Security alerts cannot be turned off.
    prefs.matrix.security = { inApp: true, email: true, sms: true, push: true };
    const linked = new Set(childrenOf(parent).map((c) => c.id));
    prefs.overrides = (prefs.overrides ?? []).filter((o) => linked.has(o.studentId));
    db().preferences[parent.id] = prefs;
    save();
    return prefs;
  }),

  /* Public certificate verification (no login). Only the first name is shown. */
  route(
    'get',
    '/public/certificates/:id',
    ({ params }): PublicCertificate => {
      const c = db().certificates.find((x) => x.id === params.id?.toUpperCase());
      if (!c) throw new HttpError(404, 'NOT_FOUND', 'No certificate with this ID.');
      const s = student(c.studentId);
      return {
        id: c.id,
        firstName: s?.firstName ?? 'Student',
        course: c.course,
        issuedOn: c.issuedOn,
        status: c.status,
        issuer: 'Athena Learning Solutions',
      };
    },
    { auth: false },
  ),
];
