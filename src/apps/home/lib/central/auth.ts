import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import { AdminRole } from '@home/types/centralCms';

export const CENTRAL_SESSION_COOKIE = 'mr_home_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface CentralSession {
  username: string;
  role: AdminRole;
  exp: number;
}

function getSecret(): string {
  return (
    process.env.HOME_SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    'mr-techniques-home-dev-session-secret-change-in-production'
  );
}

export function hashPasswordScrypt(password: string, salt?: string): { hash: string; salt: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return { hash: derived, salt: usedSalt };
}

export function verifyPasswordScrypt(password: string, storedHash: string, storedSalt: string): boolean {
  try {
    const derived = crypto.scryptSync(password, storedSalt, 64);
    const storedBuf = Buffer.from(storedHash, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

export function getAdminCredentials(): { username: string; password: string; role: AdminRole } {
  return {
    username: process.env.HOME_ADMIN_USERNAME || 'admin',
    password: process.env.HOME_ADMIN_PASSWORD || 'mrtechniques2026',
    role: 'owner',
  };
}

function signPayload(payload: string): string {
  return crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
}

export function createCentralSessionToken(username: string, role: AdminRole = 'owner'): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = Buffer.from(JSON.stringify({ u: username, r: role, exp }), 'utf-8').toString('base64url');
  return `${payload}.${signPayload(payload)}`;
}

export function verifyCentralSessionToken(token: string | undefined | null): CentralSession | null {
  if (!token || !token.includes('.')) return null;
  const [payload, providedSig] = token.split('.');
  if (!payload || !providedSig) return null;

  const expectedSig = signPayload(payload);
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      u?: string;
      r?: AdminRole;
      exp?: number;
    };
    if (!parsed.u || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return {
      username: parsed.u,
      role: parsed.r === 'editor' ? 'editor' : 'owner',
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export async function getCentralSession(): Promise<CentralSession | null> {
  const store = await cookies();
  const token = store.get(CENTRAL_SESSION_COOKIE)?.value;
  return verifyCentralSessionToken(token);
}

/**
 * Simple CSRF same-origin verification for state-mutating admin requests.
 */
export function verifyCsrfOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true; // non-browser or same-origin navigation without Origin header
  try {
    const originHost = new URL(origin).host;
    const reqHost = req.headers.get('x-forwarded-host') || req.headers.get('host');
    if (!reqHost) return true;
    return originHost === reqHost;
  } catch {
    return false;
  }
}

export const OAUTH_STATE_COOKIE = 'mr_central_oauth_state';

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function getAllowedAdminEmails(): string[] {
  const raw = process.env.ADMIN_ALLOWED_EMAILS || process.env.ADMIN_EMAIL || '';
  return raw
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

export function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// In-memory login rate limiter (5 attempts per 15 min per IP)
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
