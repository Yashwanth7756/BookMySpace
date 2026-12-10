import api from './axios';
import { Booking, Approval } from '../types';

export const bookingsApi = {
  create: (data: Record<string, unknown>) => api.post<Booking>('/bookings', data),
  mine: () => api.get<Booking[]>('/bookings/mine'),
  get: (id: string) =>
    api.get<{ booking: Booking; approvalHistory: Approval[] }>(`/bookings/${id}`),
  approve: (id: string, comments: string) =>
    api.post<Booking>(`/bookings/${id}/approve`, { comments }),
  reject: (id: string, comments: string) =>
    api.post<Booking>(`/bookings/${id}/reject`, { comments }),
  cancel: (id: string) => api.post<Booking>(`/bookings/${id}/cancel`),
  pending: () => api.get<Booking[]>('/approvals/pending'),
  approverHistory: () => api.get<Approval[]>('/approvals/history'),
};
