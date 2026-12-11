/* In-memory mock database, persisted to localStorage so demo changes survive a reload. */
import type {
  AuditEntry,
  DeviceSession,
  LinkMethod,
  LinkStatus,
  NotificationCategory,
  Parent,
  Preferences,
  Relationship,
  School,
} from '@/types';
import {
  DEFAULT_PREFERENCES,
  LAKSHMI_PREFERENCES,
  schools as seedSchools,
  seedCertificates,
  seedStudents,
  type CertificateRecord,
  type StudentRecord,
} from './seed';

export interface ParentRecord extends Parent {
  password: string;
  linkLockedUntil?: number;
}

export interface LinkRecord {
  parentId: string;
  studentId: string;
  requestId: string;
  method: LinkMethod;
  relationship: Relationship;
  linkedAt: string;
  active: boolean;
}

export interface RequestRecord {
  id: string;
  parentId: string;
  schoolId: string;
  studentId: string;
  relationship: Relationship;
  status: LinkStatus;
  method: LinkMethod | null;
  createdAt: string;
  decidedAt?: string;
  reason?: string;
  attemptsLeft: number;
  otpCode?: string;
  otpExpiresAt?: number;
}

export interface NotificationRecord {
  id: string;
  parentId: string;
  studentId: string | null;
  category: NotificationCategory;
  title: string;
  detail: string;
  createdAt: string;
  read: boolean;
  to: string;
}

export interface LoginAttempt {
  failures: number;
  lockedUntil?: number;
}

export interface DB {
  version: number;
  schools: School[];
  students: StudentRecord[];
  certificates: CertificateRecord[];
  parents: ParentRecord[];
  links: LinkRecord[];
  requests: RequestRecord[];
  notifications: NotificationRecord[];
  preferences: Record<string, Preferences>;
  audit: AuditEntry[];
  sessions: { token: string; parentId: string; createdAt: string }[];
  devices: Record<string, DeviceSession[]>;
  loginAttempts: Record<string, LoginAttempt>;
  mobileOtp: Record<string, { expiresAt: number; resendAt: number }>;
}

const STORAGE_KEY = 'als-parent-mockdb-v1';
const DB_VERSION = 1;

function minutesAgo(min: number): string {
  return new Date(Date.now() - min * 60000).toISOString();
}

export function createSeed(): DB {
  const lakshmi: ParentRecord = {
    id: 'PAR-0001',
    fullName: 'Lakshmi Narayanan',
    email: 'lakshmi.n@mail.demo',
    password: 'Parent@123',
    mobile: '9840012345',
    emailVerified: true,
    mobileVerified: true,
    language: 'English',
    relationshipDefault: 'Mother',
    consent: { version: 'v1.2', acceptedAt: '12 Jun 2026' },
    twoStep: false,
    createdAt: '2026-06-12T09:10:00.000Z',
  };
  const newParent: ParentRecord = {
    id: 'PAR-0002',
    fullName: 'Arjun Mehta',
    email: 'new.parent@mail.demo',
    password: 'Parent@123',
    mobile: '9811122233',
    emailVerified: true,
    mobileVerified: true,
    language: 'English',
    consent: { version: 'v1.2', acceptedAt: '10 Dec 2026' },
    twoStep: false,
    createdAt: '2026-12-10T10:00:00.000Z',
  };

  const A = 'ALS-SCH-0001-S014';
  const D = 'ALS-SCH-0004-S032';

  const notifications: NotificationRecord[] = [
    {
      id: 'NTF-0001',
      parentId: 'PAR-0001',
      studentId: A,
      category: 'live',
      title: 'Live class starts in 15 minutes',
      detail: 'Telling time with clocks · Ms. Nandhini R · 4:00 PM',
      createdAt: minutesAgo(2),
      read: false,
      to: `/parent/c/${A}/live`,
    },
    {
      id: 'NTF-0002',
      parentId: 'PAR-0001',
      studentId: A,
      category: 'announcement',
      title: 'Greenfield announcement: Annual Day 20 Dec',
      detail: 'Classes end at 12:30 PM on Annual Day.',
      createdAt: minutesAgo(55),
      read: false,
      to: `/parent/c/${A}`,
    },
    {
      id: 'NTF-0003',
      parentId: 'PAR-0001',
      studentId: A,
      category: 'due',
      title: 'Clock faces worksheet due tomorrow',
      detail: 'Mathematics · assignment · due 14 Dec',
      createdAt: minutesAgo(180),
      read: false,
      to: `/parent/c/${A}/results?tab=assignments`,
    },
    {
      id: 'NTF-0004',
      parentId: 'PAR-0001',
      studentId: D,
      category: 'live',
      title: 'Integers revision today at 5:30 PM',
      detail: 'Mrs. Kavitha S · Mathematics',
      createdAt: minutesAgo(240),
      read: false,
      to: `/parent/c/${D}/live`,
    },
    {
      id: 'NTF-0005',
      parentId: 'PAR-0001',
      studentId: A,
      category: 'achievement',
      title: 'Aarav earned Time Keeper (+25 XP)',
      detail: 'Badge for finishing the clock games.',
      createdAt: minutesAgo(60 * 26),
      read: true,
      to: `/parent/c/${A}/achievements`,
    },
    {
      id: 'NTF-0006',
      parentId: 'PAR-0001',
      studentId: A,
      category: 'results',
      title: 'Result published: Mathematics unit test 2',
      detail: '42/50 · grade A2',
      createdAt: minutesAgo(60 * 24 * 2),
      read: true,
      to: `/parent/c/${A}/results/WRK-0103`,
    },
    {
      id: 'NTF-0007',
      parentId: 'PAR-0001',
      studentId: null,
      category: 'account',
      title: 'Link approved by Lotus International',
      detail: 'You can now follow Diya Narayanan (Class 7-A).',
      createdAt: minutesAgo(60 * 24 * 9),
      read: true,
      to: '/parent/children',
    },
    {
      id: 'NTF-0008',
      parentId: 'PAR-0001',
      studentId: null,
      category: 'account',
      title: 'New sign-in from Chrome on Windows',
      detail: 'Chennai, IN. If this was not you, change your password.',
      createdAt: minutesAgo(60 * 24 * 10),
      read: true,
      to: '/parent/settings/security',
    },
  ];

  return {
    version: DB_VERSION,
    schools: structuredClone(seedSchools),
    students: structuredClone(seedStudents()),
    certificates: structuredClone(seedCertificates),
    parents: [lakshmi, newParent],
    links: [
      {
        parentId: 'PAR-0001',
        studentId: A,
        requestId: 'LNK-0003',
        method: 'guardian_match',
        relationship: 'Mother',
        linkedAt: '12 Jun 2026',
        active: true,
      },
      {
        parentId: 'PAR-0001',
        studentId: D,
        requestId: 'LNK-0011',
        method: 'school_approval',
        relationship: 'Mother',
        linkedAt: '2 Dec 2026',
        active: true,
      },
    ],
    requests: [
      {
        id: 'LNK-0003',
        parentId: 'PAR-0001',
        schoolId: 'ALS-SCH-0001',
        studentId: A,
        relationship: 'Mother',
        status: 'verified',
        method: 'guardian_match',
        createdAt: '12 Jun 2026',
        decidedAt: '12 Jun 2026',
        attemptsLeft: 5,
      },
      {
        id: 'LNK-0009',
        parentId: 'PAR-0001',
        schoolId: 'ALS-SCH-0004',
        studentId: 'ALS-SCH-0004-S023',
        relationship: 'Mother',
        status: 'expired',
        method: null,
        createdAt: '27 Nov 2026',
        decidedAt: '27 Nov 2026',
        reason: 'Wrong Student ID. The request expired.',
        attemptsLeft: 0,
      },
      {
        id: 'LNK-0011',
        parentId: 'PAR-0001',
        schoolId: 'ALS-SCH-0004',
        studentId: D,
        relationship: 'Mother',
        status: 'approved',
        method: 'school_approval',
        createdAt: '28 Nov 2026',
        decidedAt: '2 Dec 2026',
        attemptsLeft: 5,
      },
      {
        id: 'LNK-0014',
        parentId: 'PAR-0001',
        schoolId: 'ALS-SCH-0003',
        studentId: 'ALS-SCH-0003-S011',
        relationship: 'Mother',
        status: 'pending',
        method: 'school_approval',
        createdAt: '10 Dec 2026',
        attemptsLeft: 5,
      },
    ],
    notifications,
    preferences: {
      'PAR-0001': structuredClone(LAKSHMI_PREFERENCES),
      'PAR-0002': structuredClone(DEFAULT_PREFERENCES),
    },
    audit: [
      {
        id: 'AUD-0001',
        at: '12 Jun 2026, 9:14 AM',
        actor: 'Lakshmi Narayanan (parent)',
        action: 'Link verified',
        studentId: A,
        requestId: 'LNK-0003',
        method: 'Guardian contact match + OTP',
      },
      {
        id: 'AUD-0002',
        at: '27 Nov 2026, 6:40 PM',
        actor: 'Lakshmi Narayanan (parent)',
        action: 'Request expired',
        studentId: 'ALS-SCH-0004-S023',
        requestId: 'LNK-0009',
        method: 'Wrong Student ID',
      },
      {
        id: 'AUD-0003',
        at: '2 Dec 2026, 11:05 AM',
        actor: 'School admin, Lotus International',
        action: 'Link approved',
        studentId: D,
        requestId: 'LNK-0011',
        method: 'School approval',
      },
      {
        id: 'AUD-0004',
        at: '10 Dec 2026, 8:20 PM',
        actor: 'Lakshmi Narayanan (parent)',
        action: 'Link requested',
        studentId: 'ALS-SCH-0003-S011',
        requestId: 'LNK-0014',
        method: 'School approval (no contact match)',
      },
    ],
    sessions: [],
    devices: {
      'PAR-0001': [
        {
          id: 'DEV-2',
          device: 'Chrome on Windows',
          location: 'Chennai, IN',
          lastActive: '2 hours ago',
          current: false,
        },
        {
          id: 'DEV-3',
          device: 'ALS app on Android',
          location: 'Chennai, IN',
          lastActive: 'Yesterday',
          current: false,
        },
      ],
    },
    loginAttempts: {},
    mobileOtp: {},
  };
}

let state: DB | null = null;

function storage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function db(): DB {
  if (state) return state;
  const raw = storage()?.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as DB;
      if (parsed.version === DB_VERSION) {
        state = parsed;
        return state;
      }
    } catch {
      /* fall through to a fresh seed */
    }
  }
  state = createSeed();
  save();
  return state;
}

export function save() {
  if (state) storage()?.setItem(STORAGE_KEY, JSON.stringify(state));
}

/** Restores the seed. Used by "Reset demo data" and by tests. */
export function resetDb() {
  state = createSeed();
  save();
}

/** Tests only: drop the in-memory copy so the next read comes from localStorage, like a page reload. */
export function reloadDbFromStorage() {
  state = null;
}
