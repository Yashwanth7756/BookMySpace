import api from './axios';
import { Venue, Booking } from '../types';

export const venuesApi = {
  list: () => api.get<Venue[]>('/venues'),
  get: (id: string) => api.get<Venue>(`/venues/${id}`),
  availability: (id: string, date: string) =>
    api.get<Booking[]>(`/venues/${id}/availability?date=${date}`),
  create: (data: Partial<Venue>) => api.post<Venue>('/venues', data),
  update: (id: string, data: Partial<Venue>) => api.patch<Venue>(`/venues/${id}`, data),
};
