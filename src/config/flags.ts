/**
 * Open decisions from the brief. Keep them configurable; nothing here is final.
 */
export const flags = {
  /** Who pays: 'school' (default), 'student' or 'mixed'. The Payments module stays a placeholder until on. */
  parentPayments: false,
  payer: 'school' as 'school' | 'student' | 'mixed',
  /** Parent-to-teacher messaging. Off in Phase 1. */
  parentMessaging: false,
  /** Teachers may post chapter notes for parents. */
  teacherParentNotes: true,
  /** Two-step sign-in: 'optional' or 'required'. */
  twoStep: 'optional' as 'optional' | 'required',
  /** Leaderboard visibility: only the child's own band. */
  leaderboard: 'own-band' as const,
  /** More than this many minutes after the start counts as "Joined late". */
  lateJoinMinutes: 5,
  /** Both guardians may link the same child. No limit in the demo. */
  maxGuardiansPerChild: Infinity,
};

export const otpConfig = {
  length: 6,
  expirySeconds: 10 * 60,
  resendSeconds: 60,
  maxLinkAttempts: 5,
  linkLockMinutes: 30,
  maxLoginFailures: 5,
  loginLockMinutes: 15,
  /** Demo only: the guardian OTP the simulated school SMS "sends". */
  demoLinkCode: '246810',
};

/** Fixed "today" for the demo data set. */
export const DEMO_TODAY_LABEL = 'Thu 11 Dec';
