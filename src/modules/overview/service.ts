import { api } from '@/services/http';
import type { OverviewData } from '@/types';

export const overviewService = {
  get: () => api.get<OverviewData>('/overview'),
};
