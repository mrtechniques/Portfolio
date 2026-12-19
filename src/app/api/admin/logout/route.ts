import { NextResponse } from 'next/server';
import { getAdminSession, SESSION_COOKIE_NAME } from '@/lib/admin/auth';
import { readCmsDb, writeCmsDb, appendAuditLog } from '@/lib/admin/db';

export async function POST() {
  const session = await getAdminSession();
  if (session) {
    const db = readCmsDb();
    appendAuditLog(db, {
      actorEmail: session.email,
      action: 'auth.logout',
      entityType: 'auth',
      entityId: session.userId,
      summary: 'Admin signed out.',
    });
    writeCmsDb(db);
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  });
  return res;
}
