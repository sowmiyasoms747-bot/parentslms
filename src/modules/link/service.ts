import { api } from '@/services/http';
import type { LinkRequest, LookupResult, Relationship } from '@/types';

export const linkService = {
  lookup: (schoolId: string, studentId: string) =>
    api.post<LookupResult>('/link/lookup', { schoolId, studentId }),
  create: (input: { schoolId: string; studentId: string; relationship: Relationship; confirm: boolean }) =>
    api.post<LinkRequest>('/link-requests', input),
  get: (requestId: string) => api.get<LinkRequest>(`/link-requests/${requestId}`),
  list: () => api.get<LinkRequest[]>('/link-requests', { shell: true }),
  verify: (requestId: string, code: string) =>
    api.post<LinkRequest>(`/link-requests/${requestId}/verify`, { code }),
  resend: (requestId: string) => api.post<LinkRequest>(`/link-requests/${requestId}/resend`),
  cancel: (requestId: string) => api.post<LinkRequest>(`/link-requests/${requestId}/cancel`),
  /** Demo only: stands in for the School Admin's decision. */
  simulateDecision: (requestId: string, decision: 'approve' | 'reject', reason?: string) =>
    api.post<LinkRequest>(`/link-requests/${requestId}/simulate`, { decision, reason }),
};
