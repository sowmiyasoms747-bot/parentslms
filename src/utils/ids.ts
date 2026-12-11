/** Next ID from existing records: LNK-0014 -> LNK-0015. Never reuses a number. */
export function nextId(prefix: string, existing: string[], width = 4): string {
  const re = new RegExp(`^${prefix.replace(/[-]/g, '\\-')}(\\d+)$`);
  const max = existing.reduce((m, id) => {
    const match = re.exec(id);
    return match ? Math.max(m, Number(match[1])) : m;
  }, 0);
  return `${prefix}${String(max + 1).padStart(width, '0')}`;
}

export const SCHOOL_ID_RE = /^ALS-SCH-\d{4}$/;
export const STUDENT_ID_RE = /^ALS-SCH-\d{4}-S\d{3}$/;
