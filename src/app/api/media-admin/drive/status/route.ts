import { NextResponse } from 'next/server';
import { getCentralSession } from '@home/lib/central/auth';
import {
  getRootFolderId,
  getValidDriveAccessToken,
  isDriveOAuthConfigured,
  readEncryptedDriveTokens,
} from '@media/lib/admin/driveClient';

export async function GET() {
  const session = await getCentralSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const configured = isDriveOAuthConfigured();
  const rootFolderId = getRootFolderId();
  const stored = readEncryptedDriveTokens();

  if (!stored) {
    return NextResponse.json({
      configured,
      rootConfigured: Boolean(rootFolderId),
      rootFolderId,
      connected: false,
      needsReconnect: false,
      connectedEmail: null,
      selectedFolders: [],
      lastSyncedAt: null,
    });
  }

  const tokenCheck = await getValidDriveAccessToken();
  return NextResponse.json({
    configured,
    rootConfigured: Boolean(rootFolderId),
    rootFolderId,
    connected: Boolean(tokenCheck.accessToken),
    needsReconnect: tokenCheck.needsReconnect,
    reason: tokenCheck.reason || null,
    connectedEmail: tokenCheck.connectedEmail || stored.connectedEmail || null,
    selectedFolders: rootFolderId ? [rootFolderId] : [],
    lastSyncedAt: stored.updatedAt || null,
  });
}
