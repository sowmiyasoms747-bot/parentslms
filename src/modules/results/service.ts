import { api } from '@/services/http';
import type { ResultDetail, WorkItem } from '@/types';
import { toCsv } from '@/utils/download';

export const resultsService = {
  list: (studentId: string) => api.get<WorkItem[]>(`/students/${studentId}/work`),
  detail: (studentId: string, workId: string) =>
    api.get<ResultDetail>(`/students/${studentId}/work/${workId}`),
};

export const RESULT_CSV_HEADERS = [
  'Work',
  'Subject',
  'Type',
  'Date',
  'Term',
  'Status',
  'Marks',
  'Out of',
  'Percent',
];

/** Only published or graded marks are exported. Hidden marks never reach the client, and are blanked here too. */
export function resultRows(items: WorkItem[]) {
  return items.map((w) => {
    const released = w.status === 'published' || w.status === 'graded';
    const m = released ? w.marks : undefined;
    return [
      w.title,
      w.subject,
      w.typeLabel,
      w.dateLabel,
      w.term,
      w.statusLabel,
      m ? m.scored : '',
      m ? m.max : '',
      m ? `${Math.round((m.scored / m.max) * 100)}%` : '',
    ];
  });
}

export const resultsCsv = (items: WorkItem[]) => toCsv(RESULT_CSV_HEADERS, resultRows(items));
