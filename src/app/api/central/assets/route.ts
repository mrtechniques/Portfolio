import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getCentralSession, verifyCsrfOrigin } from '@home/lib/central/auth';
import {
  UPLOADS_DIR,
  addAssetRecord,
  appendAuditLog,
  deleteAssetRecord,
  ensureSharedCmsInitialized,
  readAssets,
} from '@home/lib/central/store';
import { CentralAsset } from '@home/types/centralCms';

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'video/mp4',
  'video/webm',
]);
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

export async function GET() {
  const session = await getCentralSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  return NextResponse.json({ assets: readAssets() });
}

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'CSRF validation failed' }, { status: 403 });
  }
  const session = await getCentralSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  ensureSharedCmsInitialized();
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const folderRaw = String(formData.get('folder') || 'general');
    const alt = String(formData.get('alt') || '');
    const tagsRaw = String(formData.get('tags') || '');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }
    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json({ error: `Unsupported file type: ${file.type}` }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'File exceeds 25 MB limit' }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase().replace(/[^a-z0-9.]/g, '') || '.bin';
    const filename = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
    const dest = path.join(UPLOADS_DIR, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(dest, buffer);

    const validFolders: CentralAsset['folder'][] = ['general', 'branding', 'home', 'software', 'media'];
    const folder = validFolders.includes(folderRaw as CentralAsset['folder'])
      ? (folderRaw as CentralAsset['folder'])
      : 'general';

    const asset = addAssetRecord({
      id: `ast-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      filename,
      originalName: file.name,
      url: `/api/central/uploads/${filename}`,
      mimeType: file.type,
      sizeBytes: file.size,
      folder,
      alt,
      tags: tagsRaw
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      uploadedAt: new Date().toISOString(),
      uploadedBy: session.username,
    });

    appendAuditLog({
      actor: session.username,
      role: session.role,
      scope: 'assets',
      action: 'upload_asset',
      summary: `Uploaded ${file.name} (${Math.round(file.size / 1024)} KB) to ${folder}`,
    });

    return NextResponse.json({ ok: true, asset }, { status: 201 });
  } catch (err) {
    console.error('[central/assets] Upload error:', err);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'CSRF validation failed' }, { status: 403 });
  }
  const session = await getCentralSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing asset id' }, { status: 400 });

  const res = deleteAssetRecord(id, session.username, session.role);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status || 400 });
  }
  return NextResponse.json({ ok: true });
}
