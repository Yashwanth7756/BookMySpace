import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { getPendingForUser, getApprovalHistoryForUser } from '../services/approval.service';

export async function getPendingHandler(req: AuthRequest, res: Response): Promise<void> {
  try {
    const pending = await getPendingForUser(
      req.user!._id.toString(),
      req.user!.role
    );
    res.json(pending);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
}

export async function getApproverHistoryHandler(req: AuthRequest, res: Response): Promise<void> {
  try {
    const history = await getApprovalHistoryForUser(req.user!._id.toString());
    res.json(history);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
}
