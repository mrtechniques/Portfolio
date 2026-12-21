import { NextRequest, NextResponse } from 'next/server';
import {
  verifyPassword,
  createSessionToken,
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  checkLoginRateLimit,
  recordFailedLogin,
  clearLoginAttempts,
} from '@/lib/admin/auth';
import { readCmsDb, writeCmsDb, appendAuditLog } from '@/lib/admin/db';

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'local';

  const rate = checkLoginRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Try again in ${rate.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';

  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
  }

  const db = readCmsDb();
  const user = db.admins.find((a) => a.email.toLowerCase() === email);

  if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
    recordFailedLogin(ip);
    appendAuditLog(db, {
      actorEmail: email || 'unknown',
      action: 'auth.login_failed',
      entityType: 'auth',
      summary: `Failed admin sign-in attempt from ${ip}.`,
    });
    writeCmsDb(db);
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  clearLoginAttempts(ip);
  user.lastLoginAt = new Date().toISOString();
  appendAuditLog(db, {
    actorEmail: user.email,
    action: 'auth.login',
    entityType: 'auth',
    entityId: user.id,
    summary: `Admin signed in from ${ip}.`,
  });
  writeCmsDb(db);

  const safeUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    lastLoginAt: user.lastLoginAt,
  };

  const token = createSessionToken(safeUser);
  const res = NextResponse.json({ user: safeUser });
  res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
  return res;
}
