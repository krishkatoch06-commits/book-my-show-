import { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifySessionToken } from '../lib/auth-crypto.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

const OWNER_ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL || 'krishkatoch025@gmail.com'
).toLowerCase();

export interface UserRecord {
  id: number;
  uid: string;
  name: string;
  email: string;
  phone: string | null;
  city: string | null;
  role: string;
}

export interface AuthRequest extends Request {
  userRecord?: UserRecord;
}

async function upsertFirebaseUser(
  uid: string,
  email: string,
  displayName?: string
): Promise<UserRecord> {
  const normalizedEmail = email.toLowerCase();
  const isOwnerAdmin = normalizedEmail === OWNER_ADMIN_EMAIL;

  const existingByEmail = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (existingByEmail.length > 0) {
    const existing = existingByEmail[0];
    const nextRole = isOwnerAdmin ? 'admin' : existing.role;
    const updated = await db
      .update(users)
      .set({
        uid,
        role: nextRole,
        name: existing.name || displayName || normalizedEmail.split('@')[0],
      })
      .where(eq(users.id, existing.id))
      .returning({
        id: users.id,
        uid: users.uid,
        name: users.name,
        email: users.email,
        phone: users.phone,
        city: users.city,
        role: users.role,
      });
    return updated[0];
  }

  const inserted = await db
    .insert(users)
    .values({
      uid,
      email: normalizedEmail,
      name: displayName || normalizedEmail.split('@')[0],
      role: isOwnerAdmin ? 'admin' : 'user',
      city: 'Mumbai',
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: normalizedEmail,
      },
    })
    .returning({
      id: users.id,
      uid: users.uid,
      name: users.name,
      email: users.email,
      phone: users.phone,
      city: users.city,
      role: users.role,
    });

  return inserted[0];
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const token = authHeader.split('Bearer ')[1]?.trim();
  if (!token) {
    return res.status(401).json({ error: 'Authentication token is missing.' });
  }

  try {
    if (token.startsWith('cb.')) {
      const payload = verifySessionToken(token);
      if (!payload) {
        return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
      }
      const rows = await db
        .select({
          id: users.id,
          uid: users.uid,
          name: users.name,
          email: users.email,
          phone: users.phone,
          city: users.city,
          role: users.role,
        })
        .from(users)
        .where(eq(users.id, payload.userId))
        .limit(1);

      if (rows.length === 0) {
        return res.status(401).json({ error: 'User account not found.' });
      }
      req.userRecord = rows[0];
      return next();
    }

    const decodedToken = await adminAuth.verifyIdToken(token);
    const email = decodedToken.email || `${decodedToken.uid}@cinebook.local`;
    const userRecord = await upsertFirebaseUser(
      decodedToken.uid,
      email,
      decodedToken.name
    );
    req.userRecord = userRecord;
    return next();
  } catch (error) {
    console.error('Auth verification failed:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid credentials' });
  }
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.userRecord) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.userRecord.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator privileges required.' });
  }
  return next();
};
