import type { NextFunction, Request, Response } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifyAndSyncAdmin } from '../db/registrations.ts';
import type { AdminUserRecord } from '../shared/hackathon.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  adminRecord?: AdminUserRecord;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty authentication token.' });
    return;
  }

  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
    return;
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session token.' });
    return;
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  await requireAuth(req, res, async () => {
    const email = req.user?.email;
    const uid = req.user?.uid;
    if (!email || !uid) {
      res.status(403).json({ error: 'Forbidden: A verified email address is required.' });
      return;
    }

    try {
      const adminRecord = await verifyAndSyncAdmin(uid, email, req.user?.name);
      if (!adminRecord) {
        res.status(403).json({
          error: 'Forbidden: Your account is not authorized to access the administrator dashboard.',
        });
        return;
      }
      req.adminRecord = adminRecord;
      next();
    } catch (error) {
      console.error('Admin verification error:', error);
      res.status(500).json({ error: 'Unable to verify administrator privileges right now.' });
    }
  });
};
