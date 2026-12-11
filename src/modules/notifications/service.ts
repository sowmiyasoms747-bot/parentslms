import { api } from '@/services/http';
import type { AppNotification, Preferences } from '@/types';

export const notificationsService = {
  list: () => api.get<AppNotification[]>('/notifications'),
  /** For the bell in the top bar. */
  listForShell: () => api.get<AppNotification[]>('/notifications', { shell: true }),
  markRead: (id: string) => api.post<{ ok: true }>(`/notifications/${id}/read`),
  markAllRead: () => api.post<{ ok: true }>('/notifications/read-all'),
  preferences: () => api.get<Preferences>('/preferences'),
  savePreferences: (prefs: Preferences) => api.put<Preferences>('/preferences', prefs),
};
