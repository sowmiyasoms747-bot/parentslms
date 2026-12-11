import { api } from '@/services/http';
import type { AuditEntry, LinkedChild } from '@/types';

export const childrenService = {
  list: () => api.get<LinkedChild[]>('/children', { shell: true }),
  remove: (studentId: string, confirm: string) =>
    api.post<{ ok: true }>(`/children/${studentId}/remove`, { confirm }),
  /** Demo only: the school revokes a link. */
  simulateRevoke: (studentId: string) => api.post<{ ok: true }>(`/demo/revoke/${studentId}`),
  audit: () => api.get<AuditEntry[]>('/audit'),
};
