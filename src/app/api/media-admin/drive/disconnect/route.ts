import { NextResponse } from 'next/server';
import { getCentralSession } from '@home/lib/central/auth';
import { appendAuditLog } from '@home/lib/central/store';
import { deleteDriveTokens } from '@media/lib/admin/driveClient';

export async function POST() {
  const session = await getCentralSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  deleteDriveTokens();
  appendAuditLog({
    actor: session.username,
    role: session.role,
    scope: 'media',
    action: 'drive_disconnected',
    summary: 'Disconnected persistent Google Drive account',
  });

  return NextResponse.json({ ok: true });
}
