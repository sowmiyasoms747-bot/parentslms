import { api } from '@/services/http';
import type { Chapter, ChapterDetail, StudentSummary, Subject } from '@/types';

export const progressService = {
  get: (studentId: string) =>
    api.get<{ student: StudentSummary; subjects: Subject[]; chapters: Chapter[] }>(
      `/students/${studentId}/progress`,
    ),
  chapter: (studentId: string, subjectId: string, chapterId: string) =>
    api.get<ChapterDetail>(`/students/${studentId}/progress/${subjectId}/${chapterId}`),
};
