import { NextResponse } from 'next/server';
import { getCentralSession } from '@home/lib/central/auth';
async function getAdminSession() { const s = await getCentralSession(); return s ? { userId: 'central-owner', email: s.username + '@mrtechniques.local', name: s.username, role: s.role, exp: s.exp } : null; }
import { clearDriveTokens, readCmsDb, writeCmsDb, appendAuditLog } from '@media/lib/admin/db';

export async function POST() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  clearDriveTokens();
  const db = readCmsDb();
  db.driveSettings.connectedEmail = undefined;
  appendAuditLog(db, {
    actorEmail: session.email,
    action: 'drive.disconnected',
    entityType: 'drive',
    summary: 'Disconnected Google Drive account and cleared server-side tokens.',
  });
  writeCmsDb(db);

  return NextResponse.json({ ok: true });
}
