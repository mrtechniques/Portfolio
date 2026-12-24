import { NextRequest, NextResponse } from 'next/server';
import { getCentralSession, verifyCsrfOrigin } from '@home/lib/central/auth';
import { appendAuditLog } from '@home/lib/central/store';
import {
  getRootFolderId,
  getValidDriveAccessToken,
  isInsideRootFolder,
  isValidDriveId,
} from '@media/lib/admin/driveClient';

export async function GET(req: NextRequest) {
  const session = await getCentralSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rootId = getRootFolderId();
  if (!rootId) {
    return NextResponse.json(
      { error: 'GOOGLE_DRIVE_ROOT_FOLDER_ID is not configured in .env.local.' },
      { status: 400 }
    );
  }

  const tokenResult = await getValidDriveAccessToken();
  if (!tokenResult.accessToken) {
    return NextResponse.json(
      {
        error: tokenResult.needsReconnect
          ? 'Google Drive connection expired or was revoked. Please click Reconnect.'
          : 'Google Drive is not connected yet.',
        needsReconnect: tokenResult.needsReconnect,
      },
      { status: 401 }
    );
  }

  const requestedFolderId = req.nextUrl.searchParams.get('folderId') || rootId;
  if (!isValidDriveId(requestedFolderId)) {
    return NextResponse.json({ error: 'Invalid folder ID.' }, { status: 400 });
  }

  const allowed = await isInsideRootFolder(tokenResult.accessToken, requestedFolderId);
  if (!allowed) {
    return NextResponse.json(
      { error: 'Forbidden: folder is outside GOOGLE_DRIVE_ROOT_FOLDER_ID.' },
      { status: 403 }
    );
  }

  const query = encodeURIComponent(`'${requestedFolderId}' in parents and trashed = false`);
  const fields = encodeURIComponent(
    'files(id, name, mimeType, size, thumbnailLink, modifiedTime, parents)'
  );

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&pageSize=100&orderBy=folder,name`,
    { headers: { Authorization: `Bearer ${tokenResult.accessToken}` } }
  );

  if (!res.ok) {
    return NextResponse.json({ error: 'Failed to browse Google Drive folder.' }, { status: 502 });
  }

  const data = (await res.json()) as { files?: unknown[] };
  return NextResponse.json({
    rootFolderId: rootId,
    folderId: requestedFolderId,
    files: data.files || [],
  });
}

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'CSRF validation failed' }, { status: 403 });
  }
  const session = await getCentralSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rootId = getRootFolderId();
  if (!rootId) {
    return NextResponse.json({ error: 'GOOGLE_DRIVE_ROOT_FOLDER_ID is not configured.' }, { status: 400 });
  }

  const tokenResult = await getValidDriveAccessToken();
  if (!tokenResult.accessToken) {
    return NextResponse.json({ error: 'Google Drive not connected.', needsReconnect: tokenResult.needsReconnect }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      action?: 'mkdir' | 'rename' | 'move';
      parentId?: string;
      fileId?: string;
      targetFolderId?: string;
      name?: string;
    };

    if (body.action === 'mkdir') {
      const parentId = body.parentId || rootId;
      const folderName = String(body.name || '').trim();
      if (!folderName) return NextResponse.json({ error: 'Folder name is required.' }, { status: 400 });
      if (!(await isInsideRootFolder(tokenResult.accessToken, parentId))) {
        return NextResponse.json({ error: 'Forbidden: parent folder is outside root.' }, { status: 403 });
      }

      const res = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenResult.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: folderName,
          mimeType: 'application/vnd.google-apps.folder',
          parents: [parentId],
        }),
      });
      if (!res.ok) return NextResponse.json({ error: 'Failed to create folder.' }, { status: 502 });
      const created = await res.json();
      appendAuditLog({
        actor: session.username,
        role: session.role,
        scope: 'media',
        action: 'drive_mkdir',
        summary: `Created Drive folder "${folderName}"`,
      });
      return NextResponse.json({ ok: true, file: created }, { status: 201 });
    }

    if (body.action === 'rename') {
      const fileId = String(body.fileId || '');
      const newName = String(body.name || '').trim();
      if (!isValidDriveId(fileId) || !newName) {
        return NextResponse.json({ error: 'Valid fileId and name are required.' }, { status: 400 });
      }
      if (fileId === rootId) {
        return NextResponse.json({ error: 'Cannot rename the root portfolio folder.' }, { status: 403 });
      }
      if (!(await isInsideRootFolder(tokenResult.accessToken, fileId))) {
        return NextResponse.json({ error: 'Forbidden: file is outside root.' }, { status: 403 });
      }

      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${tokenResult.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ name: newName }),
        }
      );
      if (!res.ok) return NextResponse.json({ error: 'Failed to rename file.' }, { status: 502 });
      const updated = await res.json();
      appendAuditLog({
        actor: session.username,
        role: session.role,
        scope: 'media',
        action: 'drive_rename',
        summary: `Renamed Drive item ${fileId} to "${newName}"`,
      });
      return NextResponse.json({ ok: true, file: updated });
    }

    if (body.action === 'move') {
      const fileId = String(body.fileId || '');
      const targetFolderId = String(body.targetFolderId || '');
      if (!isValidDriveId(fileId) || !isValidDriveId(targetFolderId)) {
        return NextResponse.json({ error: 'Valid fileId and targetFolderId are required.' }, { status: 400 });
      }
      if (fileId === rootId) {
        return NextResponse.json({ error: 'Cannot move the root portfolio folder.' }, { status: 403 });
      }
      const [fileOk, targetOk] = await Promise.all([
        isInsideRootFolder(tokenResult.accessToken, fileId),
        isInsideRootFolder(tokenResult.accessToken, targetFolderId),
      ]);
      if (!fileOk || !targetOk) {
        return NextResponse.json({ error: 'Forbidden: source or destination is outside root.' }, { status: 403 });
      }

      const metaRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=parents`,
        { headers: { Authorization: `Bearer ${tokenResult.accessToken}` } }
      );
      const meta = (await metaRes.json()) as { parents?: string[] };
      const removeParents = (meta.parents || []).join(',');

      const moveUrl = new URL(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`);
      moveUrl.searchParams.set('addParents', targetFolderId);
      if (removeParents) moveUrl.searchParams.set('removeParents', removeParents);
      moveUrl.searchParams.set('fields', 'id,name,parents');

      const res = await fetch(moveUrl.toString(), {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${tokenResult.accessToken}` },
      });
      if (!res.ok) return NextResponse.json({ error: 'Failed to move item.' }, { status: 502 });
      const moved = await res.json();
      appendAuditLog({
        actor: session.username,
        role: session.role,
        scope: 'media',
        action: 'drive_move',
        summary: `Moved Drive item ${fileId} to folder ${targetFolderId}`,
      });
      return NextResponse.json({ ok: true, file: moved });
    }

    return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'CSRF validation failed' }, { status: 403 });
  }
  const session = await getCentralSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rootId = getRootFolderId();
  const fileId = req.nextUrl.searchParams.get('fileId') || '';
  if (!rootId || !isValidDriveId(fileId)) {
    return NextResponse.json({ error: 'Invalid fileId or missing root folder.' }, { status: 400 });
  }
  if (fileId === rootId) {
    return NextResponse.json({ error: 'Cannot delete the root portfolio folder.' }, { status: 403 });
  }

  const tokenResult = await getValidDriveAccessToken();
  if (!tokenResult.accessToken) {
    return NextResponse.json({ error: 'Google Drive not connected.', needsReconnect: tokenResult.needsReconnect }, { status: 401 });
  }

  if (!(await isInsideRootFolder(tokenResult.accessToken, fileId))) {
    return NextResponse.json({ error: 'Forbidden: file is outside GOOGLE_DRIVE_ROOT_FOLDER_ID.' }, { status: 403 });
  }

  // Soft-trash in Drive for safety
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${tokenResult.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ trashed: true }),
  });

  if (!res.ok) {
    return NextResponse.json({ error: 'Failed to delete file from Google Drive.' }, { status: 502 });
  }

  appendAuditLog({
    actor: session.username,
    role: session.role,
    scope: 'media',
    action: 'drive_trash',
    summary: `Moved Drive item ${fileId} to Trash`,
  });

  return NextResponse.json({ ok: true });
}
