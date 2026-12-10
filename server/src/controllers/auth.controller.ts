import { Request, Response } from 'express';
import { loginSchema } from '../validators/auth.validators';
import { loginService } from '../services/auth.service';
import { AuthRequest } from '../middleware/auth';

export async function login(req: Request, res: Response): Promise<void> {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Validation error', errors: parsed.error.flatten() });
    return;
  }
  try {
    const result = await loginService(parsed.data);
    res.json(result);
  } catch (err: any) {
    res.status(401).json({ message: err.message || 'Login failed' });
  }
}

export async function getMe(req: AuthRequest, res: Response): Promise<void> {
  res.json({ user: req.user });
}
