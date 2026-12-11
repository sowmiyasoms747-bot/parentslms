import { api } from '@/services/http';
import type { DeviceSession, Parent } from '@/types';

export const settingsService = {
  updateProfile: (input: { fullName: string; language: Parent['language']; photoUrl?: string }) =>
    api.patch<{ parent: Parent }>('/me', input),
  changeContact: (field: 'email' | 'mobile', value: string, code: string) =>
    api.post<{ parent: Parent }>('/me/contact', { field, value, code }),
  changePassword: (current: string, next: string) =>
    api.post<{ ok: true }>('/me/password', { current, next }),
  setTwoStep: (enabled: boolean) => api.patch<{ parent: Parent }>('/me/two-step', { enabled }),
  sessions: () => api.get<DeviceSession[]>('/me/sessions'),
  signOutSession: (id: string) => api.del<{ ok: true }>(`/me/sessions/${id}`),
  exportData: () => api.get<Record<string, unknown>>('/me/export'),
  deleteAccount: (confirm: string) => api.post<{ ok: true }>('/me/delete', { confirm }),
  resetDemo: () => api.post<{ ok: true }>('/demo/reset'),
};
