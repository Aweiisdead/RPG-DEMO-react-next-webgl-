import jwt from 'jsonwebtoken';
import type { AuthToken } from '@/types';

const SECRET = process.env.JWT_SECRET || 'seer_rpg_secret_key_2026';

export function signToken(payload: AuthToken): string {
  return jwt.sign(payload, SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): AuthToken | null {
  try {
    return jwt.verify(token, SECRET) as AuthToken;
  } catch {
    return null;
  }
}

/** 从 Authorization Bearer 头中提取并校验 Token */
export function authFromHeader(authHeader: string | null): AuthToken | null {
  if (!authHeader?.startsWith('Bearer ')) return null;
  return verifyToken(authHeader.slice(7));
}
