import crypto from 'crypto';
import { cookies } from 'next/headers';

export const SW_SESSION_COOKIE = 'mr_sw_admin_session';
const TTL_SECONDS = 60 * 60 * 24 * 7;

function getSecret(): string {
  return (
    process.env.SOFTWARE_SESSION_SECRET ||
    'mr-techniques-software-dev-secret-change-in-production'
  );
}

export function getAdminCredentials(): { username: string; password: string } {
  return {
    username: process.env.SOFTWARE_ADMIN_USERNAME || 'admin',
    password: process.env.SOFTWARE_ADMIN_PASSWORD || 'mrtechniques2026',
  };
}

function sign(payload: string): string {
  return crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
}

export function createSessionToken(username: string): string {
  const exp = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  const payload = Buffer.from(JSON.stringify({ u: username, exp }), 'utf-8').toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined | null): { username: string } | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      u?: string;
      exp?: number;
    };
    if (!parsed.u || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return { username: parsed.u };
  } catch {
    return null;
  }
}

export async function isAuthenticated(): Promise<{ username: string } | null> {
  const jar = await cookies();
  return verifySessionToken(jar.get(SW_SESSION_COOKIE)?.value);
}

export function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
