import { NextRequest, NextResponse } from 'next/server';
import { getCentralSession } from '@home/lib/central/auth';
import { readAuditLogs } from '@home/lib/central/store';

export async function GET(req: NextRequest) {
  const session = await getCentralSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const scope = req.nextUrl.searchParams.get('scope') || 'all';
  const limit = Math.min(200, Math.max(1, Number(req.nextUrl.searchParams.get('limit')) || 100));
  return NextResponse.json({ logs: readAuditLogs(scope, limit) });
}
