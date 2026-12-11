import { api } from '@/services/http';
import type { Parent } from '@/types';

export const onboardingService = {
  me: () => api.get<{ parent: Parent; next: string }>('/me', { shell: true }),
  verifyEmail: () => api.post<{ parent: Parent }>('/me/verify-email'),
  sendMobileOtp: () => api.post<{ expiresAt: number; resendAt: number }>('/me/mobile-otp'),
  verifyMobile: (code: string) => api.post<{ parent: Parent; next: string }>('/me/verify-mobile', { code }),
};
