import { NextRequest, NextResponse } from 'next/server';
import { getCentralSession } from '@home/lib/central/auth';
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
  const fileId = req.nextUrl.searchParams.get('fileId') || '';
  if (!rootId || !isValidDriveId(fileId)) {
    return NextResponse.json({ error: 'Invalid fileId or missing root folder.' }, { status: 400 });
  }

  const tokenResult = await getValidDriveAccessToken();
  if (!tokenResult.accessToken) {
    return NextResponse.json({ error: 'Google Drive not connected.' }, { status: 401 });
  }

  if (!(await isInsideRootFolder(tokenResult.accessToken, fileId))) {
    return NextResponse.json(
      { error: 'Forbidden: file is outside GOOGLE_DRIVE_ROOT_FOLDER_ID.' },
      { status: 403 }
    );
  }

  const metaRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=name,mimeType`,
    { headers: { Authorization: `Bearer ${tokenResult.accessToken}` } }
  );
  if (!metaRes.ok) {
    return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  }
  const meta = (await metaRes.json()) as { name?: string; mimeType?: string };

  const dlRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    { headers: { Authorization: `Bearer ${tokenResult.accessToken}` } }
  );
  if (!dlRes.ok) {
    return NextResponse.json({ error: 'Failed to download file.' }, { status: 502 });
  }

  const bytes = await dlRes.arrayBuffer();
  const safeName = (meta.name || 'download').replace(/["\r\n]/g, '');

  return new NextResponse(bytes, {
    status: 200,
    headers: {
      'Content-Type': meta.mimeType || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${safeName}"`,
    },
  });
}
