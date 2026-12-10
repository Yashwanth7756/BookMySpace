import { z } from 'zod';

export const createUserSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8),
  department: z.string().default(''),
  role: z.enum(['ORGANIZER', 'HOD', 'PRINCIPAL', 'VENUE_INCHARGE', 'ADMIN']),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
