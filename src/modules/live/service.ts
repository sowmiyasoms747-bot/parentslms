import { api } from '@/services/http';
import type { LiveData } from '@/types';

export const liveService = {
  get: (studentId: string) => api.get<LiveData>(`/students/${studentId}/live`),
};
