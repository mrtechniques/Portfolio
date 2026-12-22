import { NextResponse } from 'next/server';
import {
  createSessionToken,
  getAdminCredentials,
  safeCompare,
  SW_SESSION_COOKIE,
} from '@/lib/cms/auth';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { username?: string; password?: string };
    const username = String(body.username ?? '').trim();
    const password = String(body.password ?? '');
    const expected = getAdminCredentials();

    if (!safeCompare(username, expected.username) || !safeCompare(password, expected.password)) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const token = createSessionToken(username);
    const res = NextResponse.json({ ok: true, username });
    res.cookies.set(SW_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
