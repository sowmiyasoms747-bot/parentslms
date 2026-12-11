import { api } from '@/services/http';
import type { AchievementsData, PublicCertificate } from '@/types';

export const achievementsService = {
  get: (studentId: string) => api.get<AchievementsData>(`/students/${studentId}/achievements`),
  verifyCertificate: (certificateId: string) =>
    api.get<PublicCertificate>(`/public/certificates/${certificateId}`),
};
