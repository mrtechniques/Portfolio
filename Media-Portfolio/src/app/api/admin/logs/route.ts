import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin/auth';
import { readCmsDb } from '@/lib/admin/db';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = readCmsDb();
  return NextResponse.json({ logs: db.auditLogs });
}
