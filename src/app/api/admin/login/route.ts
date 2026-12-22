import { NextRequest, NextResponse } from 'next/server';
import {
  CENTRAL_SESSION_COOKIE,
  checkLoginRateLimit,
  clearLoginAttempts,
  createCentralSessionToken,
  getAdminCredentials,
  recordFailedLogin,
  safeCompare,
  verifyCsrfOrigin,
} from '@home/lib/central/auth';
import { appendAuditLog } from '@home/lib/central/store';

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'CSRF validation failed' }, { status: 403 });
  }

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'local';

  const limit = checkLoginRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many failed attempts. Try again in ${limit.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as { username?: string; password?: string };
    const username = String(body.username ?? '').trim();
    const password = String(body.password ?? '');

    const expected = getAdminCredentials();
    const userOk = safeCompare(username, expected.username);
    const passOk = safeCompare(password, expected.password);

    if (!userOk || !passOk) {
      recordFailedLogin(ip);
      appendAuditLog({
        actor: username || 'unknown',
        role: 'editor',
        scope: 'auth',
        action: 'login_failed',
        summary: `Failed admin login attempt from ${ip}`,
      });
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    clearLoginAttempts(ip);
    const token = createCentralSessionToken(username, expected.role);
    appendAuditLog({
      actor: username,
      role: expected.role,
      scope: 'auth',
      action: 'login_success',
      summary: `Signed into Centralized Admin Control Center`,
    });

    const res = NextResponse.json({ ok: true, username, role: expected.role });
    res.cookies.set(CENTRAL_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid request payload' }, { status: 400 });
  }
}
