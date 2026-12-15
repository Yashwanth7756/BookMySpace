import api from './axios';
import { User, AdminStats } from '../types';

export const adminApi = {
  users: () => api.get<User[]>('/admin/users'),
  createUser: (data: Record<string, unknown>) => api.post<User>('/admin/users', data),
  stats: () => api.get<AdminStats>('/admin/stats'),
};
