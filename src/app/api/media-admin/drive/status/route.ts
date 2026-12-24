import { NextResponse } from 'next/server';
import { getCentralSession } from '@home/lib/central/auth';
async function getAdminSession() { const s = await getCentralSession(); return s ? { userId: 'central-owner', email: s.username + '@mrtechniques.local', name: s.username, role: s.role, exp: s.exp } : null; }
import { readCmsDb, readDriveTokens } from '@media/lib/admin/db';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const configured = Boolean(
    process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      process.env.GOOGLE_REDIRECT_URI
  );
  const tokens = readDriveTokens();
  const db = readCmsDb();

  return NextResponse.json({
    configured,
    connected: Boolean(tokens?.refresh_token || tokens?.access_token),
    connectedEmail: tokens?.connectedEmail || db.driveSettings.connectedEmail,
    selectedFolders: db.driveSettings.selectedFolders,
    lastSyncedAt: db.driveSettings.lastSyncedAt,
  });
}
