import { api } from '@/services/http';
import type { SessionInfo } from '@/types';

export const authService = {
  login: (email: string, password: string) => api.post<SessionInfo>('/auth/login', { email, password }),
  register: (input: {
    fullName: string;
    email: string;
    mobile: string;
    password: string;
    consent: boolean;
  }) => api.post<SessionInfo>('/auth/register', input),
  forgot: (email: string) => api.post<{ ok: true }>('/auth/forgot', { email }),
  logout: () => api.post<{ ok: true }>('/auth/logout'),
};
