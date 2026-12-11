/* Seed data for the mock API. IDs follow the Super Admin formats. */
import type {
  Band,
  Badge,
  Chapter,
  ChapterStatus,
  Lesson,
  Preferences,
  RangeKey,
  Relationship,
  School,
  StepState,
  Subject,
  TeacherNote,
  UpcomingLive,
  WorkStatus,
  WorkType,
} from '@/types';

/* ---------- Internal record shapes (server side only) ---------- */

export interface GuardianContact {
  name: string;
  mobile: string;
  email: string;
}

export interface WorkRecord {
  id: string;
  title: string;
  subjectId: string;
  subject: string;
  type: WorkType;
  typeLabel: string;
  dateLabel: string;
  dateISO: string;
  term: 'Term 1' | 'Term 2';
  status: WorkStatus;
  dueThisWeek?: boolean;
  dueLastWeek?: boolean;
  /** Teacher-entered marks. Stripped by the API until the result is published or graded. */
  marks?: { scored: number; max: number };
  detail?: {
    grade: string;
    classAverage: number;
    timeTakenMin: number | null;
    attempt: string;
    publishedOn: string;
    sections: { name: string; scored: number; max: number; markedBy: 'Auto-marked' | 'Teacher' }[];
    practise: string[];
    strengths: string[];
    feedback: { text: string; by: string; date: string } | null;
  };
  /** Teacher-only draft. Never sent to parents. */
  draftFeedback?: string;
}

export interface LiveHistoryRecord {
  id: string;
  title: string;
  subject: string;
  dateLabel: string;
  start: string; // "16:00"
  durationMin: number;
  joined: string | null;
  left: string | null;
  recording: { status: 'watched' | 'not_watched' | 'none'; percent?: number };
  week: 'this' | 'last' | 'earlier';
}

export interface ChapterDetailRecord {
  lessons: Lesson[];
  timeSpent: { minutes: number; targetMinutes: number; sessions: number; lastOpened: string };
  teacherNote?: TeacherNote & { visibility: 'parents' | 'teacher_only' };
}

export interface ActivityRecord {
  minutes: { label: string; minutes: number }[];
  caption: string;
  lessonsCompleted: number;
  lessonsNote: string;
  liveJoined: number;
  liveTotal: number;
}

export interface StudentRecord {
  id: string;
  firstName: string;
  lastName: string;
  schoolId: string;
  classLabel: string;
  band: Band;
  avatarColor: string;
  lastActive: string;
  guardianContacts: GuardianContact[];
  subjects: Subject[];
  chapters: Chapter[];
  chapterDetails: Record<string, ChapterDetailRecord>;
  activity: Record<RangeKey, ActivityRecord>;
  work: WorkRecord[];
  live: {
    upcoming: UpcomingLive[];
    history: LiveHistoryRecord[];
    term: {
      joined: number;
      total: number;
      avgMinutes: number;
      recordingsWatched: number;
      recordingsAvailable: number;
    };
  };
  achievements: {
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
  };
}

export interface CertificateRecord {
  id: string;
  studentId: string;
  course: string;
  issuedOn: string;
  status: 'valid' | 'revoked';
}

/* ---------- Schools ---------- */

export const schools: School[] = [
  {
    id: 'ALS-SCH-0001',
    name: 'Greenfield Public School',
    shortName: 'Greenfield',
    board: 'CBSE',
    city: 'Chennai',
    packageName: 'Primary Explorer',
    validUntil: '31 Mar 2027',
    contactEmail: 'office@greenfield.demo',
  },
  {
    id: 'ALS-SCH-0003',
    name: 'Sunrise Vidyalaya',
    shortName: 'Sunrise',
    board: 'CBSE',
    city: 'Coimbatore',
    packageName: 'Primary Explorer',
    validUntil: '31 Mar 2027',
    contactEmail: 'admin@sunrise.demo',
  },
  {
    id: 'ALS-SCH-0004',
    name: 'Lotus International',
    shortName: 'Lotus',
    board: 'CBSE',
    city: 'Bengaluru',
    packageName: 'Middle Achiever',
    validUntil: '31 Mar 2027',
    contactEmail: 'parents@lotus.demo',
  },
];

/* ---------- Helpers ---------- */

const LAKSHMI_MOBILE = '9840012345';
const LAKSHMI_EMAIL = 'lakshmi.n@mail.demo';

function j(theory: StepState, video: StepState, game: StepState, quiz: StepState) {
  return { theory, video, game, quiz };
}

function ch(
  subjectId: string,
  no: number,
  title: string,
  percent: number,
  status: ChapterStatus,
  quizScore: string | null,
): Chapter {
  const journey =
    status === 'completed'
      ? j('done', 'done', 'done', 'done')
      : status === 'quiz_pending'
        ? j('done', 'done', 'done', 'current')
        : status === 'in_progress'
          ? percent >= 40
            ? j('done', 'current', 'todo', 'todo')
            : j('current', 'todo', 'todo', 'todo')
          : j('todo', 'todo', 'todo', 'todo');
  return { id: `${subjectId}-c${no}`, subjectId, no, title, percent, journey, quizScore, status };
}

/** Builds a plausible lesson list for chapters that have no hand-written detail. */
export function genericLessons(chapter: Chapter): Lesson[] {
  const st = (s: StepState): Lesson['status'] =>
    s === 'done' ? 'done' : s === 'current' ? 'in_progress' : 'not_started';
  return [
    {
      id: `${chapter.id}-l1`,
      type: 'theory',
      title: `Introducing ${chapter.title.toLowerCase()}`,
      detail: chapter.journey.theory === 'done' ? 'Read · 6 pages' : '6 pages',
      status: st(chapter.journey.theory),
    },
    {
      id: `${chapter.id}-l2`,
      type: 'video',
      title: `${chapter.title}: explained`,
      detail:
        chapter.journey.video === 'done'
          ? 'Video 4:30 · watched 100%'
          : chapter.journey.video === 'current'
            ? 'Video 4:30 · watched 40%, resumes 1:48'
            : 'Video 4:30',
      status: st(chapter.journey.video),
      percent: chapter.journey.video === 'done' ? 100 : chapter.journey.video === 'current' ? 40 : 0,
    },
    {
      id: `${chapter.id}-l3`,
      type: 'game',
      title: `${chapter.title} challenge`,
      detail: chapter.journey.game === 'done' ? 'Game · 2 plays, best 8/10' : 'Game',
      status: st(chapter.journey.game),
    },
    {
      id: `${chapter.id}-l4`,
      type: 'quiz',
      title: 'Check your understanding',
      detail: chapter.quizScore ? `Quiz · scored ${chapter.quizScore}` : 'Quiz · 6 questions',
      status: chapter.quizScore ? 'done' : st(chapter.journey.quiz),
    },
  ];
}

function week(values: number[], labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) {
  return values.map((minutes, i) => ({ label: labels[i]!, minutes }));
}
const TERM_LABELS = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* ---------- Aarav (full data set) ---------- */

const aaravChapters: Chapter[] = [
  ch('maths', 1, 'Building with bricks', 100, 'completed', '9/10'),
  ch('maths', 2, 'Long and short', 100, 'completed', '8/10'),
  ch('maths', 3, 'A trip to Bhopal', 100, 'completed', '9/10'),
  ch('maths', 4, 'The way the world looks', 80, 'quiz_pending', null),
  ch('maths', 5, 'Tick-tick-tick', 45, 'in_progress', null),
  ch('maths', 6, 'Halves and quarters', 0, 'not_started', null),
  ch('english', 1, 'Together we can', 100, 'completed', '8/10'),
  ch('english', 2, 'The tinkling bells', 100, 'completed', '9/10'),
  ch('english', 3, 'Be smart, be safe', 85, 'quiz_pending', null),
  ch('english', 4, 'One thing at a time', 40, 'in_progress', null),
  ch('english', 5, 'The old stag', 0, 'not_started', null),
  ch('evs', 1, 'Living together', 100, 'completed', '7/10'),
  ch('evs', 2, 'Exploring our neighbourhood', 70, 'quiz_pending', null),
  ch('evs', 3, 'Nature trail', 40, 'in_progress', null),
  ch('evs', 4, 'Growing up with nature', 0, 'not_started', null),
  ch('evs', 5, 'Food for health', 0, 'not_started', null),
];

const aarav: StudentRecord = {
  id: 'ALS-SCH-0001-S014',
  firstName: 'Aarav',
  lastName: 'Narayanan',
  schoolId: 'ALS-SCH-0001',
  classLabel: 'Class 4-B',
  band: 'Primary',
  avatarColor: '#D97706',
  lastActive: 'Today, 7:42 AM',
  guardianContacts: [{ name: 'Lakshmi Narayanan', mobile: LAKSHMI_MOBILE, email: LAKSHMI_EMAIL }],
  subjects: [
    {
      id: 'maths',
      name: 'Mathematics',
      teacher: 'Ms. Nandhini R',
      teacherId: 'ALS-SCH-0001-T003',
      percent: 68,
      lessonsDone: 14,
      lessonsTotal: 21,
      avgQuiz: 84,
      currentChapter: 'Ch 5 · Tick-tick-tick',
      currentLesson: 'Half past and quarter to',
    },
    {
      id: 'english',
      name: 'English',
      teacher: 'Mrs. Rekha P',
      teacherId: 'ALS-SCH-0001-T005',
      percent: 74,
      lessonsDone: 11,
      lessonsTotal: 15,
      avgQuiz: 79,
      currentChapter: 'Ch 4 · One thing at a time',
      currentLesson: 'Reading: A busy morning',
    },
    {
      id: 'evs',
      name: 'EVS',
      teacher: 'Mr. Senthil K',
      teacherId: 'ALS-SCH-0001-T007',
      percent: 52,
      lessonsDone: 9,
      lessonsTotal: 17,
      avgQuiz: 71,
      currentChapter: 'Ch 3 · Nature trail',
      currentLesson: 'Leaves and their shapes',
    },
  ],
  chapters: aaravChapters,
  chapterDetails: {
    'maths-c5': {
      lessons: [
        {
          id: 'l-501',
          type: 'theory',
          title: 'Reading the clock face',
          detail: 'Read · 5 pages',
          status: 'done',
        },
        {
          id: 'l-502',
          type: 'video',
          title: 'Hours and minutes',
          detail: 'Video 5:20 · watched 100%',
          status: 'done',
          percent: 100,
        },
        {
          id: 'l-503',
          type: 'game',
          title: 'Match the clocks',
          detail: 'Game · 3 plays, best 9/10',
          status: 'done',
        },
        {
          id: 'l-504',
          type: 'video',
          title: 'Half past and quarter to',
          detail: 'Video 4:48 · watched 62%, resumes 2:58',
          status: 'in_progress',
          percent: 62,
        },
        {
          id: 'l-505',
          type: 'quiz',
          title: 'Check your understanding',
          detail: 'Quiz · 6 questions',
          status: 'not_started',
        },
      ],
      timeSpent: { minutes: 47, targetMinutes: 75, sessions: 4, lastOpened: 'Today, 7:42 AM' },
      teacherNote: {
        text: "Aarav reads o'clock times well. Practise half past and quarter to at home with a real clock.",
        by: 'Ms. Nandhini R',
        date: '9 Dec',
        visibility: 'parents',
      },
    },
    'maths-c4': {
      lessons: genericLessons(aaravChapters[3]!),
      timeSpent: { minutes: 58, targetMinutes: 70, sessions: 5, lastOpened: '8 Dec' },
      teacherNote: {
        text: 'Needs a nudge on left/right views; reviewing in class next week.',
        by: 'Ms. Nandhini R',
        date: '8 Dec',
        visibility: 'teacher_only',
      },
    },
  },
  activity: {
    week: {
      minutes: week([38, 52, 24, 61, 44, 18, 0]),
      caption: '',
      lessonsCompleted: 12,
      lessonsNote: '+3 on last week',
      liveJoined: 2,
      liveTotal: 2,
    },
    last: {
      minutes: week([42, 35, 50, 28, 40, 22, 10]),
      caption: '',
      lessonsCompleted: 9,
      lessonsNote: '−2 on the week before',
      liveJoined: 1,
      liveTotal: 2,
    },
    term: {
      minutes: week([22, 31, 35, 33, 40, 38, 37], TERM_LABELS),
      caption: '',
      lessonsCompleted: 34,
      lessonsNote: 'Since 2 Jun',
      liveJoined: 14,
      liveTotal: 16,
    },
  },
  work: [
    {
      id: 'WRK-0101',
      title: 'Shapes practice quiz',
      subjectId: 'maths',
      subject: 'Mathematics',
      type: 'quiz',
      typeLabel: 'Quiz',
      dateLabel: 'Due 10 Dec',
      dateISO: '2026-12-10',
      term: 'Term 1',
      status: 'overdue',
      dueThisWeek: true,
    },
    {
      id: 'WRK-0102',
      title: 'Clock faces worksheet',
      subjectId: 'maths',
      subject: 'Mathematics',
      type: 'assignment',
      typeLabel: 'Assignment',
      dateLabel: 'Due 14 Dec',
      dateISO: '2026-12-14',
      term: 'Term 1',
      status: 'due',
      dueThisWeek: true,
    },
    {
      id: 'WRK-0103',
      title: 'Mathematics unit test 2',
      subjectId: 'maths',
      subject: 'Mathematics',
      type: 'exam',
      typeLabel: 'Native exam',
      dateLabel: '6 Dec',
      dateISO: '2026-12-06',
      term: 'Term 1',
      status: 'published',
      marks: { scored: 42, max: 50 },
      detail: {
        grade: 'A2',
        classAverage: 71,
        timeTakenMin: 34,
        attempt: '1 of 1',
        publishedOn: '9 Dec',
        sections: [
          { name: 'Section A · Objective', scored: 18, max: 20, markedBy: 'Auto-marked' },
          { name: 'Section B · Short answer', scored: 14, max: 15, markedBy: 'Teacher' },
          { name: 'Section C · Word problems', scored: 10, max: 15, markedBy: 'Teacher' },
        ],
        practise: ['Word problems with time', 'Converting minutes to hours'],
        strengths: ['Measuring length'],
        feedback: {
          text: 'Strong objective work. In word problems Aarav set up the steps correctly but missed units twice. Remind him to write cm or min with every answer.',
          by: 'Ms. Nandhini R',
          date: '9 Dec',
        },
      },
    },
    {
      id: 'WRK-0104',
      title: 'English term 1 test',
      subjectId: 'english',
      subject: 'English',
      type: 'exam',
      typeLabel: 'Exam',
      dateLabel: '5 Dec',
      dateISO: '2026-12-05',
      term: 'Term 1',
      status: 'awaiting_release',
      marks: { scored: 38, max: 50 },
      draftFeedback: 'DRAFT: spelling slips in section B — check before release.',
    },
    {
      id: 'WRK-0105',
      title: 'My family tree',
      subjectId: 'evs',
      subject: 'EVS',
      type: 'assignment',
      typeLabel: 'Assignment',
      dateLabel: '28 Nov',
      dateISO: '2026-11-28',
      term: 'Term 1',
      status: 'graded',
      marks: { scored: 18, max: 20 },
      detail: {
        grade: 'A1',
        classAverage: 76,
        timeTakenMin: null,
        attempt: 'Submitted 27 Nov',
        publishedOn: '1 Dec',
        sections: [
          { name: 'Content', scored: 9, max: 10, markedBy: 'Teacher' },
          { name: 'Presentation', scored: 9, max: 10, markedBy: 'Teacher' },
        ],
        practise: ['Labelling relationships'],
        strengths: ['Neat drawing', 'Complete family details'],
        feedback: { text: 'Lovely, detailed tree. Well done, Aarav.', by: 'Mr. Senthil K', date: '1 Dec' },
      },
    },
    {
      id: 'WRK-0106',
      title: 'Long and short',
      subjectId: 'maths',
      subject: 'Mathematics',
      type: 'quiz',
      typeLabel: 'Quiz',
      dateLabel: '21 Nov',
      dateISO: '2026-11-21',
      term: 'Term 1',
      status: 'published',
      marks: { scored: 8, max: 10 },
      detail: {
        grade: 'A2',
        classAverage: 74,
        timeTakenMin: 9,
        attempt: '1 of 2',
        publishedOn: '21 Nov',
        sections: [{ name: 'Objective questions', scored: 8, max: 10, markedBy: 'Auto-marked' }],
        practise: ['Estimating length'],
        strengths: ['Reading a ruler'],
        feedback: null,
      },
    },
    {
      id: 'WRK-0107',
      title: 'Rhyming words',
      subjectId: 'english',
      subject: 'English',
      type: 'assignment',
      typeLabel: 'Assignment',
      dateLabel: 'Submitted 8 Dec',
      dateISO: '2026-12-08',
      term: 'Term 1',
      status: 'submitted',
      dueLastWeek: true,
    },
    {
      id: 'WRK-0108',
      title: 'Plants around us',
      subjectId: 'evs',
      subject: 'EVS',
      type: 'quiz',
      typeLabel: 'Quiz',
      dateLabel: '14 Nov',
      dateISO: '2026-11-14',
      term: 'Term 1',
      status: 'published',
      marks: { scored: 7, max: 10 },
      detail: {
        grade: 'B1',
        classAverage: 69,
        timeTakenMin: 11,
        attempt: '1 of 2',
        publishedOn: '14 Nov',
        sections: [{ name: 'Objective questions', scored: 7, max: 10, markedBy: 'Auto-marked' }],
        practise: ['Parts of a plant'],
        strengths: ['Naming local trees'],
        feedback: null,
      },
    },
    {
      id: 'WRK-0109',
      title: 'English unit test 2',
      subjectId: 'english',
      subject: 'English',
      type: 'exam',
      typeLabel: 'Exam',
      dateLabel: 'Scheduled 18 Dec',
      dateISO: '2026-12-18',
      term: 'Term 1',
      status: 'upcoming',
    },
  ],
  live: {
    upcoming: [
      {
        id: 'LIVE-1201',
        title: 'Telling time with clocks',
        subject: 'Mathematics',
        teacher: 'Ms. Nandhini R',
        dateLabel: 'Today',
        timeLabel: '4:00–4:45 PM',
        isToday: true,
      },
      {
        id: 'LIVE-1202',
        title: 'Story time: Nasruddin',
        subject: 'English',
        teacher: 'Mrs. Rekha P',
        dateLabel: 'Tue 16 Dec',
        timeLabel: '4:00–4:45 PM',
        isToday: false,
      },
    ],
    history: [
      {
        id: 'LIVE-1190',
        title: 'Measuring length',
        subject: 'Mathematics',
        dateLabel: '11 Dec',
        start: '16:00',
        durationMin: 45,
        joined: '16:02',
        left: '16:41',
        recording: { status: 'watched', percent: 80 },
        week: 'this',
      },
      {
        id: 'LIVE-1185',
        title: 'Phonics: silent letters',
        subject: 'English',
        dateLabel: '9 Dec',
        start: '16:00',
        durationMin: 45,
        joined: '16:00',
        left: '16:45',
        recording: { status: 'none' },
        week: 'this',
      },
      {
        id: 'LIVE-1179',
        title: 'Water around us',
        subject: 'EVS',
        dateLabel: '5 Dec',
        start: '16:00',
        durationMin: 45,
        joined: null,
        left: null,
        recording: { status: 'not_watched' },
        week: 'last',
      },
      {
        id: 'LIVE-1176',
        title: 'Shapes and patterns',
        subject: 'Mathematics',
        dateLabel: '4 Dec',
        start: '16:00',
        durationMin: 45,
        joined: '16:11',
        left: '16:44',
        recording: { status: 'watched', percent: 100 },
        week: 'last',
      },
    ],
    term: { joined: 14, total: 16, avgMinutes: 38, recordingsWatched: 5, recordingsAvailable: 7 },
  },
  achievements: {
    xp: 1240,
    xpThisWeek: 180,
    level: 6,
    levelName: 'Explorer',
    xpToNext: 260,
    streak: 9,
    bestStreak: 14,
    coins: 340,
    badges: [
      { id: 'b1', name: 'Time Keeper', earned: true, earnedOn: '10 Dec', icon: 'clock' },
      { id: 'b2', name: 'Shape Spotter', earned: true, earnedOn: '4 Dec', icon: 'shape' },
      { id: 'b3', name: '7-day streak', earned: true, earnedOn: '9 Dec', icon: 'flame' },
      { id: 'b4', name: 'Quiz Champ', earned: true, earnedOn: '21 Nov', icon: 'quiz' },
      { id: 'b5', name: 'Bookworm', earned: true, earnedOn: '2 Nov', icon: 'book' },
      { id: 'b6', name: 'Number Ninja', earned: true, earnedOn: '14 Oct', icon: 'number' },
      { id: 'b7', name: 'Fraction Finder', earned: false, hint: 'Play 3 fraction games', icon: 'fraction' },
      { id: 'b8', name: '30-day streak', earned: false, hint: 'Learn 30 days in a row', icon: 'flame' },
    ],
    xpBreakdown: [
      { label: 'Theory', xp: 35 },
      { label: 'Video', xp: 50 },
      { label: 'Games', xp: 45 },
      { label: 'Quizzes', xp: 40 },
      { label: 'Badge bonus', xp: 10 },
    ],
    bandNotice: 'Top 25% of 4-B',
  },
};

/* ---------- Diya (smaller set) ---------- */

const diyaChapters: Chapter[] = [
  ch('maths', 1, 'Integers', 100, 'completed', '17/20'),
  ch('maths', 2, 'Fractions and decimals', 85, 'quiz_pending', null),
  ch('maths', 3, 'Data handling', 30, 'in_progress', null),
  ch('maths', 4, 'Simple equations', 0, 'not_started', null),
  ch('science', 1, 'Nutrition in plants', 100, 'completed', '8/10'),
  ch('science', 2, 'Heat', 100, 'completed', '7/10'),
  ch('science', 3, 'Motion and time', 60, 'in_progress', null),
  ch('science', 4, 'Electric current and its effects', 0, 'not_started', null),
  ch('english', 1, 'Three questions', 100, 'completed', '9/10'),
  ch('english', 2, 'A gift of chappals', 70, 'quiz_pending', null),
  ch('english', 3, 'Gopal and the hilsa fish', 0, 'not_started', null),
];

const diya: StudentRecord = {
  id: 'ALS-SCH-0004-S032',
  firstName: 'Diya',
  lastName: 'Narayanan',
  schoolId: 'ALS-SCH-0004',
  classLabel: 'Class 7-A',
  band: 'Middle School',
  avatarColor: '#0284C7',
  lastActive: 'Yesterday, 8:15 PM',
  // The school holds the father's contact only, so Lakshmi's link needed school approval.
  guardianContacts: [{ name: 'Ravi Narayanan', mobile: '9840077001', email: 'ravi.n@mail.demo' }],
  subjects: [
    {
      id: 'maths',
      name: 'Mathematics',
      teacher: 'Mrs. Kavitha S',
      teacherId: 'ALS-SCH-0004-T008',
      percent: 61,
      lessonsDone: 16,
      lessonsTotal: 26,
      avgQuiz: 78,
      currentChapter: 'Ch 3 · Data handling',
      currentLesson: 'Mean, median and mode',
    },
    {
      id: 'science',
      name: 'Science',
      teacher: 'Mrs. Kavitha S',
      teacherId: 'ALS-SCH-0004-T008',
      percent: 58,
      lessonsDone: 14,
      lessonsTotal: 24,
      avgQuiz: 74,
      currentChapter: 'Ch 3 · Motion and time',
      currentLesson: 'Measuring speed',
    },
    {
      id: 'english',
      name: 'English',
      teacher: 'Ms. Priya D',
      teacherId: 'ALS-SCH-0004-T011',
      percent: 70,
      lessonsDone: 12,
      lessonsTotal: 17,
      avgQuiz: 81,
      currentChapter: 'Ch 2 · A gift of chappals',
      currentLesson: 'Vocabulary practice',
    },
  ],
  chapters: diyaChapters,
  chapterDetails: {},
  activity: {
    week: {
      minutes: week([30, 45, 40, 35, 50, 20, 0]),
      caption: '',
      lessonsCompleted: 9,
      lessonsNote: 'Same as last week',
      liveJoined: 2,
      liveTotal: 2,
    },
    last: {
      minutes: week([35, 40, 25, 45, 30, 15, 20]),
      caption: '',
      lessonsCompleted: 9,
      lessonsNote: '+1 on the week before',
      liveJoined: 2,
      liveTotal: 2,
    },
    term: {
      minutes: week([28, 34, 36, 39, 41, 37, 34], TERM_LABELS),
      caption: '',
      lessonsCompleted: 42,
      lessonsNote: 'Since 2 Jun',
      liveJoined: 11,
      liveTotal: 12,
    },
  },
  work: [
    {
      id: 'WRK-0201',
      title: 'Motion and time: lab sheet',
      subjectId: 'science',
      subject: 'Science',
      type: 'assignment',
      typeLabel: 'Assignment',
      dateLabel: 'Due 12 Dec',
      dateISO: '2026-12-12',
      term: 'Term 1',
      status: 'submitted',
      dueThisWeek: true,
    },
    {
      id: 'WRK-0202',
      title: 'Science chapter test: Heat',
      subjectId: 'science',
      subject: 'Science',
      type: 'exam',
      typeLabel: 'Exam',
      dateLabel: '8 Dec',
      dateISO: '2026-12-08',
      term: 'Term 1',
      status: 'awaiting_release',
      marks: { scored: 33, max: 40 },
      draftFeedback: 'DRAFT: diagram labels incomplete.',
    },
    {
      id: 'WRK-0203',
      title: 'Integers worksheet',
      subjectId: 'maths',
      subject: 'Mathematics',
      type: 'assignment',
      typeLabel: 'Assignment',
      dateLabel: '2 Dec',
      dateISO: '2026-12-02',
      term: 'Term 1',
      status: 'graded',
      marks: { scored: 17, max: 20 },
      detail: {
        grade: 'A2',
        classAverage: 72,
        timeTakenMin: null,
        attempt: 'Submitted 1 Dec',
        publishedOn: '4 Dec',
        sections: [{ name: 'Worksheet', scored: 17, max: 20, markedBy: 'Teacher' }],
        practise: ['Subtracting negative numbers'],
        strengths: ['Number line work'],
        feedback: {
          text: 'Good work. Watch the signs when subtracting.',
          by: 'Mrs. Kavitha S',
          date: '4 Dec',
        },
      },
    },
    {
      id: 'WRK-0204',
      title: 'Fractions quiz',
      subjectId: 'maths',
      subject: 'Mathematics',
      type: 'quiz',
      typeLabel: 'Quiz',
      dateLabel: '5 Dec',
      dateISO: '2026-12-05',
      term: 'Term 1',
      status: 'published',
      marks: { scored: 9, max: 10 },
      detail: {
        grade: 'A1',
        classAverage: 75,
        timeTakenMin: 12,
        attempt: '1 of 2',
        publishedOn: '5 Dec',
        sections: [{ name: 'Objective questions', scored: 9, max: 10, markedBy: 'Auto-marked' }],
        practise: ['Dividing fractions'],
        strengths: ['Equivalent fractions'],
        feedback: null,
      },
    },
    {
      id: 'WRK-0205',
      title: 'English grammar quiz',
      subjectId: 'english',
      subject: 'English',
      type: 'quiz',
      typeLabel: 'Quiz',
      dateLabel: 'Scheduled 17 Dec',
      dateISO: '2026-12-17',
      term: 'Term 1',
      status: 'upcoming',
    },
  ],
  live: {
    upcoming: [
      {
        id: 'LIVE-2201',
        title: 'Integers revision',
        subject: 'Mathematics',
        teacher: 'Mrs. Kavitha S',
        dateLabel: 'Today',
        timeLabel: '5:30–6:15 PM',
        isToday: true,
      },
    ],
    history: [
      {
        id: 'LIVE-2190',
        title: 'Fractions in real life',
        subject: 'Mathematics',
        dateLabel: '10 Dec',
        start: '17:30',
        durationMin: 45,
        joined: '17:31',
        left: '18:15',
        recording: { status: 'none' },
        week: 'this',
      },
      {
        id: 'LIVE-2186',
        title: 'Light and shadows',
        subject: 'Science',
        dateLabel: '8 Dec',
        start: '17:30',
        durationMin: 45,
        joined: '17:30',
        left: '18:10',
        recording: { status: 'watched', percent: 100 },
        week: 'this',
      },
    ],
    term: { joined: 11, total: 12, avgMinutes: 41, recordingsWatched: 3, recordingsAvailable: 4 },
  },
  achievements: {
    xp: 2310,
    xpThisWeek: 140,
    level: 8,
    levelName: 'Pathfinder',
    xpToNext: 190,
    streak: 4,
    bestStreak: 11,
    coins: 520,
    badges: [
      { id: 'd1', name: 'Number Ninja', earned: true, earnedOn: '3 Oct', icon: 'number' },
      { id: 'd2', name: 'Quiz Champ', earned: true, earnedOn: '5 Dec', icon: 'quiz' },
      { id: 'd3', name: '7-day streak', earned: true, earnedOn: '18 Nov', icon: 'flame' },
      { id: 'd4', name: 'Fraction Finder', earned: true, earnedOn: '5 Dec', icon: 'fraction' },
      { id: 'd5', name: 'Bookworm', earned: false, hint: 'Finish 10 reading lessons', icon: 'book' },
      { id: 'd6', name: '30-day streak', earned: false, hint: 'Learn 30 days in a row', icon: 'flame' },
    ],
    xpBreakdown: [
      { label: 'Theory', xp: 30 },
      { label: 'Video', xp: 40 },
      { label: 'Games', xp: 20 },
      { label: 'Quizzes', xp: 50 },
      { label: 'Badge bonus', xp: 0 },
    ],
    bandNotice: 'Top 40% of 7-A',
  },
};

/* ---------- Link-test and other students (generic data) ---------- */

function genericStudent(opts: {
  id: string;
  firstName: string;
  lastName: string;
  schoolId: string;
  classLabel: string;
  band: Band;
  avatarColor: string;
  guardian: GuardianContact;
  teacher: string;
  teacherId: string;
}): StudentRecord {
  const chapters = [
    ch('maths', 1, 'Numbers around us', 100, 'completed', '8/10'),
    ch('maths', 2, 'Adding and taking away', 60, 'in_progress', null),
    ch('maths', 3, 'Patterns', 0, 'not_started', null),
    ch('english', 1, 'My favourite things', 100, 'completed', '9/10'),
    ch('english', 2, 'Animals we love', 30, 'in_progress', null),
  ];
  return {
    id: opts.id,
    firstName: opts.firstName,
    lastName: opts.lastName,
    schoolId: opts.schoolId,
    classLabel: opts.classLabel,
    band: opts.band,
    avatarColor: opts.avatarColor,
    lastActive: 'Yesterday, 6:05 PM',
    guardianContacts: [opts.guardian],
    subjects: [
      {
        id: 'maths',
        name: 'Mathematics',
        teacher: opts.teacher,
        teacherId: opts.teacherId,
        percent: 55,
        lessonsDone: 7,
        lessonsTotal: 13,
        avgQuiz: 80,
        currentChapter: 'Ch 2 · Adding and taking away',
        currentLesson: 'Adding on a number line',
      },
      {
        id: 'english',
        name: 'English',
        teacher: opts.teacher,
        teacherId: opts.teacherId,
        percent: 62,
        lessonsDone: 5,
        lessonsTotal: 8,
        avgQuiz: 90,
        currentChapter: 'Ch 2 · Animals we love',
        currentLesson: 'Listen and repeat',
      },
    ],
    chapters,
    chapterDetails: {},
    activity: {
      week: {
        minutes: week([20, 25, 15, 30, 22, 10, 0]),
        caption: '',
        lessonsCompleted: 5,
        lessonsNote: '+1 on last week',
        liveJoined: 1,
        liveTotal: 1,
      },
      last: {
        minutes: week([18, 20, 25, 15, 20, 5, 0]),
        caption: '',
        lessonsCompleted: 4,
        lessonsNote: 'Same as the week before',
        liveJoined: 1,
        liveTotal: 1,
      },
      term: {
        minutes: week([15, 18, 20, 22, 21, 20, 20], TERM_LABELS),
        caption: '',
        lessonsCompleted: 21,
        lessonsNote: 'Since 2 Jun',
        liveJoined: 8,
        liveTotal: 9,
      },
    },
    work: [
      {
        id: `${opts.id}-W1`,
        title: 'Number line worksheet',
        subjectId: 'maths',
        subject: 'Mathematics',
        type: 'assignment',
        typeLabel: 'Assignment',
        dateLabel: 'Due 15 Dec',
        dateISO: '2026-12-15',
        term: 'Term 1',
        status: 'due',
        dueThisWeek: true,
      },
      {
        id: `${opts.id}-W2`,
        title: 'Numbers quiz',
        subjectId: 'maths',
        subject: 'Mathematics',
        type: 'quiz',
        typeLabel: 'Quiz',
        dateLabel: '3 Dec',
        dateISO: '2026-12-03',
        term: 'Term 1',
        status: 'published',
        marks: { scored: 8, max: 10 },
        detail: {
          grade: 'A2',
          classAverage: 73,
          timeTakenMin: 8,
          attempt: '1 of 2',
          publishedOn: '3 Dec',
          sections: [{ name: 'Objective questions', scored: 8, max: 10, markedBy: 'Auto-marked' }],
          practise: ['Counting backwards'],
          strengths: ['Place value'],
          feedback: null,
        },
      },
    ],
    live: {
      upcoming: [
        {
          id: `${opts.id}-L1`,
          title: 'Story circle',
          subject: 'English',
          teacher: opts.teacher,
          dateLabel: 'Mon 15 Dec',
          timeLabel: '3:30–4:00 PM',
          isToday: false,
        },
      ],
      history: [
        {
          id: `${opts.id}-L0`,
          title: 'Counting in tens',
          subject: 'Mathematics',
          dateLabel: '10 Dec',
          start: '15:30',
          durationMin: 30,
          joined: '15:31',
          left: '16:00',
          recording: { status: 'none' },
          week: 'this',
        },
      ],
      term: { joined: 8, total: 9, avgMinutes: 26, recordingsWatched: 2, recordingsAvailable: 3 },
    },
    achievements: {
      xp: 610,
      xpThisWeek: 90,
      level: 3,
      levelName: 'Seeker',
      xpToNext: 140,
      streak: 3,
      bestStreak: 6,
      coins: 120,
      badges: [
        { id: 'g1', name: 'Number Ninja', earned: true, earnedOn: '20 Nov', icon: 'number' },
        { id: 'g2', name: '7-day streak', earned: false, hint: 'Learn 7 days in a row', icon: 'flame' },
      ],
      xpBreakdown: [
        { label: 'Theory', xp: 20 },
        { label: 'Video', xp: 30 },
        { label: 'Games', xp: 25 },
        { label: 'Quizzes', xp: 15 },
        { label: 'Badge bonus', xp: 0 },
      ],
      bandNotice: `Top 50% of ${opts.classLabel.replace('Class ', '')}`,
    },
  };
}

export function seedStudents(): StudentRecord[] {
  return [
    aarav,
    diya,
    // Matches Lakshmi's mobile: the OTP path.
    genericStudent({
      id: 'ALS-SCH-0001-S020',
      firstName: 'Meera',
      lastName: 'Narayanan',
      schoolId: 'ALS-SCH-0001',
      classLabel: 'Class 2-A',
      band: 'Primary',
      avatarColor: '#7C3AED',
      guardian: { name: 'Lakshmi Narayanan', mobile: LAKSHMI_MOBILE, email: LAKSHMI_EMAIL },
      teacher: 'Mrs. Anitha M',
      teacherId: 'ALS-SCH-0001-T009',
    }),
    // Different guardian contact: the no-match path.
    genericStudent({
      id: 'ALS-SCH-0003-S007',
      firstName: 'Ishaan',
      lastName: 'Raghavan',
      schoolId: 'ALS-SCH-0003',
      classLabel: 'Class 5-C',
      band: 'Primary',
      avatarColor: '#059669',
      guardian: { name: 'Suresh Raghavan', mobile: '9000011122', email: 'suresh.r@mail.demo' },
      teacher: 'Mr. Prakash V',
      teacherId: 'ALS-SCH-0003-T002',
    }),
    // Student behind the existing pending request LNK-0014.
    genericStudent({
      id: 'ALS-SCH-0003-S011',
      firstName: 'Tara',
      lastName: 'Menon',
      schoolId: 'ALS-SCH-0003',
      classLabel: 'Class 3-A',
      band: 'Primary',
      avatarColor: '#4F46E5',
      guardian: { name: 'Anjali Menon', mobile: '9000033344', email: 'anjali.m@mail.demo' },
      teacher: 'Mr. Prakash V',
      teacherId: 'ALS-SCH-0003-T002',
    }),
    // Student behind the expired request LNK-0009 (wrong ID).
    genericStudent({
      id: 'ALS-SCH-0004-S023',
      firstName: 'Nikhil',
      lastName: 'Rao',
      schoolId: 'ALS-SCH-0004',
      classLabel: 'Class 7-B',
      band: 'Middle School',
      avatarColor: '#DC2626',
      guardian: { name: 'Kiran Rao', mobile: '9000055566', email: 'kiran.r@mail.demo' },
      teacher: 'Mrs. Kavitha S',
      teacherId: 'ALS-SCH-0004-T008',
    }),
  ];
}

export const seedCertificates: CertificateRecord[] = [
  {
    id: 'CERT-2026-00418',
    studentId: 'ALS-SCH-0001-S014',
    course: 'Numbers to 100',
    issuedOn: '14 Oct 2026',
    status: 'valid',
  },
  {
    id: 'CERT-2026-00961',
    studentId: 'ALS-SCH-0001-S014',
    course: 'Shapes Around Us',
    issuedOn: '28 Nov 2026',
    status: 'valid',
  },
  {
    id: 'CERT-2026-00702',
    studentId: 'ALS-SCH-0004-S032',
    course: 'Integers Basics',
    issuedOn: '3 Oct 2026',
    status: 'valid',
  },
  {
    id: 'CERT-2025-00077',
    studentId: 'ALS-SCH-0004-S023',
    course: 'Fractions Starter',
    issuedOn: '12 Feb 2026',
    status: 'revoked',
  },
];

export const DEFAULT_PREFERENCES: Preferences = {
  matrix: {
    due: { inApp: true, email: true, sms: false, push: true },
    result: { inApp: true, email: true, sms: true, push: true },
    liveReminder: { inApp: true, email: false, sms: false, push: true },
    liveMissed: { inApp: true, email: true, sms: false, push: true },
    badge: { inApp: true, email: false, sms: false, push: true },
    weekly: { inApp: true, email: true, sms: false, push: false },
    announcements: { inApp: true, email: true, sms: false, push: true },
    security: { inApp: true, email: true, sms: true, push: true },
  },
  quietHours: { enabled: true, from: '21:00', to: '07:00' },
  overrides: [],
};

export const LAKSHMI_PREFERENCES: Preferences = {
  ...DEFAULT_PREFERENCES,
  overrides: [
    {
      studentId: 'ALS-SCH-0004-S032',
      rules: {
        result: { inApp: false, email: true, sms: false, push: false },
        liveReminder: { inApp: false, email: false, sms: false, push: false },
      },
    },
  ],
};

export const RELATIONSHIPS: Relationship[] = ['Mother', 'Father', 'Guardian', 'Other'];
