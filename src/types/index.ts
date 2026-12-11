/* Shared domain types. API clients that replace the mock layer must return these shapes. */

export type Band = 'Primary' | 'Middle School' | 'High School' | 'Higher Secondary';
export type Relationship = 'Mother' | 'Father' | 'Guardian' | 'Other';
export type LinkMethod = 'guardian_match' | 'school_approval';
export type LinkStatus =
  'verifying' | 'verified' | 'pending' | 'approved' | 'rejected' | 'expired' | 'cancelled' | 'removed';

export interface School {
  id: string;
  name: string;
  shortName: string;
  board: string;
  city: string;
  packageName: string;
  validUntil: string;
  contactEmail: string;
}

export interface Parent {
  id: string;
  fullName: string;
  email: string;
  mobile: string; // 10 digits, no country code
  emailVerified: boolean;
  mobileVerified: boolean;
  language: 'English' | 'Tamil' | 'Hindi';
  photoUrl?: string;
  relationshipDefault?: Relationship;
  consent: { version: string; acceptedAt: string };
  twoStep: boolean;
  createdAt: string;
}

export interface StudentSummary {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  schoolId: string;
  schoolName: string;
  schoolShortName: string;
  classLabel: string; // "Class 4-B"
  band: Band;
  avatarColor: string;
  lastActive: string;
}

export interface LinkedChild extends StudentSummary {
  linkedAt: string;
  method: LinkMethod;
  relationship: Relationship;
  requestId: string;
  schoolContactEmail: string;
  packageName: string;
  validUntil: string;
}

/** What the parent may see about a request. The child's name only appears once verified or approved. */
export interface LinkRequest {
  id: string;
  schoolId: string;
  schoolName: string;
  studentId: string;
  relationship: Relationship;
  status: LinkStatus;
  method: LinkMethod | null;
  createdAt: string;
  decidedAt?: string;
  reason?: string;
  attemptsLeft?: number;
  otpExpiresAt?: number;
  maskedParentMobile?: string;
  maskedSchoolContact?: string;
  student?: StudentSummary;
}

export interface LookupResult {
  school: { id: string; name: string; city: string };
  studentFound: true;
}

/* ---------- Learning ---------- */

export type StepState = 'done' | 'current' | 'todo';
export type ChapterStatus = 'completed' | 'in_progress' | 'quiz_pending' | 'not_started';

export interface Subject {
  id: string;
  name: string;
  teacher: string;
  teacherId: string;
  percent: number;
  lessonsDone: number;
  lessonsTotal: number;
  avgQuiz: number | null;
  currentChapter: string;
  currentLesson: string;
}

export interface Chapter {
  id: string;
  subjectId: string;
  no: number;
  title: string;
  percent: number;
  journey: { theory: StepState; video: StepState; game: StepState; quiz: StepState };
  quizScore: string | null;
  status: ChapterStatus;
}

export type LessonType = 'theory' | 'video' | 'game' | 'quiz';
export interface Lesson {
  id: string;
  type: LessonType;
  title: string;
  detail: string;
  status: 'done' | 'in_progress' | 'not_started';
  percent?: number;
}

export interface TeacherNote {
  text: string;
  by: string;
  date: string;
}

export interface ChapterDetail {
  subject: Subject;
  chapter: Chapter;
  lessons: Lesson[];
  timeSpent: { minutes: number; targetMinutes: number; sessions: number; lastOpened: string };
  teacherNote: TeacherNote | null;
}

/* ---------- Work and results ---------- */

export type WorkType = 'assignment' | 'quiz' | 'exam';
export type WorkStatus =
  'overdue' | 'due' | 'submitted' | 'awaiting_release' | 'graded' | 'published' | 'upcoming';

export interface WorkItem {
  id: string;
  title: string;
  subject: string;
  subjectId: string;
  type: WorkType;
  typeLabel: string;
  dateLabel: string;
  dateISO: string;
  term: 'Term 1' | 'Term 2';
  status: WorkStatus;
  statusLabel: string;
  /** Present only when the result is published or graded. Never sent otherwise. */
  marks?: { scored: number; max: number };
}

export interface ResultSection {
  name: string;
  scored: number;
  max: number;
  markedBy: 'Auto-marked' | 'Teacher';
}

export interface ResultDetail {
  work: WorkItem & { marks: { scored: number; max: number } };
  percent: number;
  grade: string;
  classAverage: number;
  timeTakenMin: number | null;
  attempt: string;
  publishedOn: string;
  sections: ResultSection[];
  practise: string[];
  strengths: string[];
  feedback: { text: string; by: string; date: string } | null;
}

/* ---------- Live ---------- */

export interface UpcomingLive {
  id: string;
  title: string;
  subject: string;
  teacher: string;
  dateLabel: string;
  timeLabel: string;
  isToday: boolean;
}

export type Participation = 'joined' | 'late' | 'not_joined';
export interface LiveHistoryItem {
  id: string;
  title: string;
  subject: string;
  dateLabel: string;
  joinedLabel: string | null;
  leftLabel: string | null;
  minutesInClass: number | null;
  durationMin: number;
  participation: Participation;
  minutesLate: number | null;
  recording: { status: 'watched' | 'not_watched' | 'none'; percent?: number };
}

export interface LiveData {
  upcoming: UpcomingLive[];
  history: LiveHistoryItem[];
  term: {
    joined: number;
    total: number;
    avgMinutes: number;
    recordingsWatched: number;
    recordingsAvailable: number;
  };
  lateThresholdMin: number;
}

/* ---------- Achievements ---------- */

export interface Badge {
  id: string;
  name: string;
  earned: boolean;
  earnedOn?: string;
  hint?: string;
  icon: 'clock' | 'shape' | 'flame' | 'quiz' | 'book' | 'number' | 'fraction';
}

export interface Certificate {
  id: string;
  course: string;
  issuedOn: string;
  status: 'valid' | 'revoked';
  studentName: string;
}

export interface AchievementsData {
  xp: number;
  xpThisWeek: number;
  level: number;
  levelName: string;
  xpToNext: number;
  streak: number;
  bestStreak: number;
  coins: number;
  badges: Badge[];
  xpBreakdown: { label: string; xp: number }[];
  bandNotice: string;
  certificates: Certificate[];
}

export interface PublicCertificate {
  id: string;
  firstName: string;
  course: string;
  issuedOn: string;
  status: 'valid' | 'revoked';
  issuer: string;
}

/* ---------- Dashboard and overview ---------- */

export type RangeKey = 'week' | 'last' | 'term';

export interface DashboardData {
  student: StudentSummary;
  range: RangeKey;
  kpis: {
    lessonsCompleted: number;
    lessonsNote: string;
    dueCount: number;
    overdueCount: number;
    latestResult: { workId: string; title: string; percent: number; marks: string } | null;
    liveJoined: number;
    liveTotal: number;
  };
  minutes: { label: string; minutes: number }[];
  minutesCaption: string;
  subjects: Subject[];
  due: WorkItem[];
  latestResults: WorkItem[];
  nextLive: UpcomingLive | null;
  achievements: { xp: number; level: number; levelName: string; streak: number; badgesEarned: number };
}

export interface OverviewChildCard {
  child: LinkedChild;
  stats: { lessonsWeek: number; due: number; avgQuiz: string; liveJoined: string };
  items: {
    id: string;
    kind: 'due' | 'result' | 'live' | 'awaiting';
    title: string;
    detail: string;
    to: string;
  }[];
}

export interface OverviewData {
  kpis: {
    dueThisWeek: { count: number; to: string };
    newResults: { count: number; to: string };
    liveToday: { count: number; to: string };
    unreadNotices: { count: number; to: string };
  };
  children: OverviewChildCard[];
  schoolCount: number;
}

/* ---------- Notifications and preferences ---------- */

export type NotificationCategory = 'results' | 'due' | 'live' | 'announcement' | 'account' | 'achievement';

export interface AppNotification {
  id: string;
  studentId: string | null;
  category: NotificationCategory;
  title: string;
  detail: string;
  createdAt: string;
  timeLabel?: string;
  read: boolean;
  to: string;
}

export type Channel = 'inApp' | 'email' | 'sms' | 'push';
export type PrefEvent =
  'due' | 'result' | 'liveReminder' | 'liveMissed' | 'badge' | 'weekly' | 'announcements' | 'security';
export type ChannelMatrix = Record<PrefEvent, Record<Channel, boolean>>;

export interface ChildOverride {
  studentId: string;
  rules: Partial<Record<PrefEvent, Record<Channel, boolean>>>;
}

export interface Preferences {
  matrix: ChannelMatrix;
  quietHours: { enabled: boolean; from: string; to: string };
  overrides: ChildOverride[];
}

/* ---------- Account ---------- */

export interface DeviceSession {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  current: boolean;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  studentId: string;
  requestId: string;
  method: string;
}

export interface SessionInfo {
  token: string;
  parent: Parent;
  next: string;
}
