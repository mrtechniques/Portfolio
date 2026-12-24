import { NextResponse } from 'next/server';
import { getCentralSession } from '@home/lib/central/auth';
async function getAdminSession() { const s = await getCentralSession(); return s ? { userId: 'central-owner', email: s.username + '@mrtechniques.local', name: s.username, role: s.role, exp: s.exp } : null; }
import { readCmsDb, computeDashboardSummary } from '@media/lib/admin/db';

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = readCmsDb();
  const summary = computeDashboardSummary(db);
  return NextResponse.json(summary);
}
