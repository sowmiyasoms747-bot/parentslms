import { api } from '@/services/http';
import type { DashboardData, RangeKey } from '@/types';

export const dashboardService = {
  get: (studentId: string, range: RangeKey) =>
    api.get<DashboardData>(`/students/${studentId}/dashboard?range=${range}`),
};
