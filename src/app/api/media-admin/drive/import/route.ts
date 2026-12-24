import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getCentralSession } from '@home/lib/central/auth';
async function getAdminSession() { const s = await getCentralSession(); return s ? { userId: 'central-owner', email: s.username + '@mrtechniques.local', name: s.username, role: s.role, exp: s.exp } : null; }
import { readCmsDb, writeCmsDb, appendAuditLog } from '@media/lib/admin/db';

interface ImportFileInput {
  id: string;
  name: string;
  mimeType: string;
  size?: string | number;
  width?: number;
  height?: number;
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { files?: ImportFileInput[]; targetType?: 'photo' | 'video' | 'reel' };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const files = body.files || [];
  if (!Array.isArray(files) || files.length === 0) {
    return NextResponse.json({ error: 'Select at least one Drive file.' }, { status: 400 });
  }

  const db = readCmsDb();
  const now = new Date().toISOString();
  let imported = 0;
  let skippedDuplicates = 0;

  for (const file of files) {
    const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim();
    const isVideo = file.mimeType.startsWith('video/');

    if (!isVideo && body.targetType !== 'video' && body.targetType !== 'reel') {
      if (db.photos.some((p) => p.externalId === file.id)) {
        skippedDuplicates++;
        continue;
      }
      db.photos.push({
        id: `ph-drv-${crypto.randomBytes(5).toString('hex')}`,
        provider: 'google-drive',
        externalId: file.id,
        status: 'draft', // Always imported as Draft
        sortOrder: db.photos.length + 1,
        title: cleanTitle || 'Drive Photograph',
        category: 'Editorial',
        url: `https://lh3.googleusercontent.com/d/${file.id}=s1600`,
        thumbnailUrl: `https://lh3.googleusercontent.com/d/${file.id}=s600`,
        alt: cleanTitle || 'Photograph imported from Google Drive',
        width: file.width || 1400,
        height: file.height || 1050,
        year: String(new Date().getFullYear()),
        originalFilename: file.name,
        fileSizeBytes: Number(file.size) || 0,
        createdAt: now,
        updatedAt: now,
      });
      imported++;
    } else if (body.targetType === 'reel') {
      if (db.reels.some((r) => r.externalId === file.id)) {
        skippedDuplicates++;
        continue;
      }
      db.reels.push({
        id: `reel-drv-${crypto.randomBytes(5).toString('hex')}`,
        provider: 'google-drive',
        externalId: file.id,
        status: 'draft',
        sortOrder: db.reels.length + 1,
        title: cleanTitle || 'Drive Reel',
        thumbnailUrl: `https://lh3.googleusercontent.com/d/${file.id}=s800`,
        postUrl: `https://drive.google.com/file/d/${file.id}/view`,
        mediaType: 'reel',
        aspectRatio: '9:16',
        originalFilename: file.name,
        fileSizeBytes: Number(file.size) || 0,
        createdAt: now,
        updatedAt: now,
      });
      imported++;
    } else {
      if (db.videos.some((v) => v.externalId === file.id)) {
        skippedDuplicates++;
        continue;
      }
      db.videos.push({
        id: `vid-drv-${crypto.randomBytes(5).toString('hex')}`,
        provider: 'google-drive',
        externalId: file.id,
        status: 'draft',
        sortOrder: db.videos.length + 1,
        title: cleanTitle || 'Drive Video',
        category: 'Edits',
        description: 'Imported from Google Drive as Draft. Attach optimized playback URL before publishing.',
        thumbnailUrl: `https://lh3.googleusercontent.com/d/${file.id}=s1200`,
        aspectRatio: '16:9',
        playbackType: 'external-link',
        externalUrl: `https://drive.google.com/file/d/${file.id}/view`,
        year: String(new Date().getFullYear()),
        originalFilename: file.name,
        fileSizeBytes: Number(file.size) || 0,
        createdAt: now,
        updatedAt: now,
      });
      imported++;
    }
  }

  db.driveSettings.lastSyncedAt = now;
  appendAuditLog(db, {
    actorEmail: session.email,
    action: 'drive.imported',
    entityType: 'drive',
    summary: `Imported ${imported} file(s) from Google Drive as Draft (${skippedDuplicates} duplicate(s) skipped).`,
  });
  writeCmsDb(db);

  return NextResponse.json({ imported, skippedDuplicates });
}
