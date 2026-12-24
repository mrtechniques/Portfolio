import { NextRequest, NextResponse } from 'next/server';
import { getCentralSession, verifyCsrfOrigin } from '@home/lib/central/auth';
import { appendAuditLog } from '@home/lib/central/store';
import {
  getRootFolderId,
  getValidDriveAccessToken,
  isInsideRootFolder,
  isValidDriveId,
} from '@media/lib/admin/driveClient';

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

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
    return NextResponse.json(
      { error: 'Google Drive not connected.', needsReconnect: tokenResult.needsReconnect },
      { status: 401 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const folderId = String(formData.get('folderId') || rootId);

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'File exceeds 25 MB upload limit.' }, { status: 400 });
    }
    if (!isValidDriveId(folderId)) {
      return NextResponse.json({ error: 'Invalid folder ID.' }, { status: 400 });
    }
    if (!(await isInsideRootFolder(tokenResult.accessToken, folderId))) {
      return NextResponse.json(
        { error: 'Forbidden: destination folder is outside GOOGLE_DRIVE_ROOT_FOLDER_ID.' },
        { status: 403 }
      );
    }

    const boundary = `----mrtechniques-${Date.now()}`;
    const metadata = JSON.stringify({
      name: file.name,
      parents: [folderId],
    });
    const fileBytes = Buffer.from(await file.arrayBuffer());
    const mimeType = file.type || 'application/octet-stream';

    const multipartBody = Buffer.concat([
      Buffer.from(
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n` +
          `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`
      ),
      fileBytes,
      Buffer.from(`\r\n--${boundary}--`),
    ]);

    const uploadRes = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,thumbnailLink',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenResult.accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartBody,
      }
    );

    if (!uploadRes.ok) {
      return NextResponse.json({ error: 'Failed to upload file to Google Drive.' }, { status: 502 });
    }

    const created = await uploadRes.json();
    appendAuditLog({
      actor: session.username,
      role: session.role,
      scope: 'media',
      action: 'drive_upload',
      summary: `Uploaded "${file.name}" to Google Drive`,
    });

    return NextResponse.json({ ok: true, file: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Upload failed.' }, { status: 500 });
  }
}
