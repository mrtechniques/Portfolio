import crypto from 'crypto';
import { cookies } from 'next/headers';
import { SafeAdminUser } from '@media/types/admin';

export const SESSION_COOKIE_NAME = 'mr_admin_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

// Fallback ephemeral secret ONLY for local dev if env var isn't set
const DEV_FALLBACK_SECRET = crypto
  .createHash('sha256')
  .update(`mr-techniques-local-dev-${process.cwd()}`)
  .digest('hex');

function getSessionSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || DEV_FALLBACK_SECRET;
}

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return { hash: derived, salt: usedSalt };
}

export function verifyPassword(password: string, storedHash: string, storedSalt: string): boolean {
  const derived = crypto.scryptSync(password, storedSalt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: 'owner' | 'editor';
  exp: number;
}

export function createSessionToken(user: SafeAdminUser): string {
  const payload: SessionPayload = {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

// Simple in-memory login rate limiter (5 attempts per 15 min per IP)
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 5;
const attemptsMap = new Map<string, { count: number; resetAt: number }>();

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const entry = attemptsMap.get(ip);
  if (!entry || now > entry.resetAt) {
    attemptsMap.set(ip, { count: 0, resetAt: now + LOGIN_WINDOW_MS });
    return { allowed: true };
  }
  if (entry.count >= LOGIN_MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true };
}

export function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const entry = attemptsMap.get(ip);
  if (!entry || now > entry.resetAt) {
    attemptsMap.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearLoginAttempts(ip: string): void {
  attemptsMap.delete(ip);
}

export function isUsingDefaultCredentials(): boolean {
  return !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD;
}

export const OAUTH_STATE_COOKIE_NAME = 'mr_oauth_state';

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

/**
 * Comma-separated allow-list of Google account emails allowed to access /admin.
 * Set ADMIN_ALLOWED_EMAILS="you@gmail.com,second@gmail.com" in .env
 */
export function getAllowedAdminEmails(): string[] {
  const rawList = process.env.ADMIN_ALLOWED_EMAILS || process.env.ADMIN_EMAIL || '';
  return rawList
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isEmailAllowedForAdmin(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  const allowList = getAllowedAdminEmails();
  if (allowList.length === 0) return false;
  return allowList.includes(normalized);
}
