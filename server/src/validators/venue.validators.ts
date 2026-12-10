import { z } from 'zod';

const timeRegex = /^([0-1]\d|2[0-3]):[0-5]\d$/;

export const createVenueSchema = z.object({
  name: z.string().min(2).max(100),
  location: z.string().min(2).max(200),
  capacity: z.number().int().positive(),
  facilities: z.array(z.string()).default([]),
  operatingHours: z.object({
    open: z.string().regex(timeRegex, 'Use HH:MM format'),
    close: z.string().regex(timeRegex, 'Use HH:MM format'),
  }),
  inchargeId: z.string().min(1),
  isActive: z.boolean().default(true),
});

export const updateVenueSchema = createVenueSchema.partial();

export type CreateVenueInput = z.infer<typeof createVenueSchema>;
export type UpdateVenueInput = z.infer<typeof updateVenueSchema>;
