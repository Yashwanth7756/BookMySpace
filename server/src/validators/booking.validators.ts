import { z } from 'zod';

export const createBookingSchema = z.object({
  eventName: z.string().min(3).max(200),
  eventType: z.string().min(2).max(100),
  description: z.string().min(10).max(2000),
  venueId: z.string().min(1),
  startDateTime: z.string().datetime({ offset: true }),
  endDateTime: z.string().datetime({ offset: true }),
  expectedParticipants: z.number().int().positive(),
  facilitiesRequired: z.array(z.string()).default([]),
  specialRequirements: z.string().max(1000).default(''),
  previousBookingId: z.string().optional(),
}).refine((d) => new Date(d.endDateTime) > new Date(d.startDateTime), {
  message: 'endDateTime must be after startDateTime',
  path: ['endDateTime'],
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const approvalSchema = z.object({
  comments: z.string().max(1000).default(''),
});

export const rejectionSchema = z.object({
  comments: z.string().min(5, 'Rejection reason must be at least 5 characters').max(1000),
});

export const rescheduleBookingSchema = z.object({
  venueId: z.string().min(1).optional(),
  startDateTime: z.string().datetime({ offset: true }),
  endDateTime: z.string().datetime({ offset: true }),
  reason: z.string().max(500).default(''),
}).refine((d) => new Date(d.endDateTime) > new Date(d.startDateTime), {
  message: 'endDateTime must be after startDateTime',
  path: ['endDateTime'],
});

export type RescheduleBookingInput = z.infer<typeof rescheduleBookingSchema>;
