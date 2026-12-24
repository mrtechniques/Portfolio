import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { getCentralSession } from '@home/lib/central/auth';
async function getAdminSession() { const s = await getCentralSession(); return s ? { userId: 'central-owner', email: s.username + '@mrtechniques.local', name: s.username, role: s.role, exp: s.exp } : null; }

const ALLOWED_IMAGE_TYPES = new Map<string, string>([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/avif', '.avif'],
]);

const ALLOWED_VIDEO_TYPES = new Map<string, string>([
  ['video/mp4', '.mp4'],
  ['video/webm', '.webm'],
  ['video/quicktime', '.mov'],
]);

const MAX_IMAGE_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_VIDEO_BYTES = 250 * 1024 * 1024; // 250 MB

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid multipart upload.' }, { status: 400 });
  }

  const file = formData.get('file');
  const folderRaw = String(formData.get('folder') || 'photos');
  const folder = ['photos', 'videos', 'reels', 'events'].includes(folderRaw)
    ? folderRaw
    : 'photos';

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
  }

  const isVideo = folder === 'videos' || folder === 'reels';
  const extFromMime =
    ALLOWED_IMAGE_TYPES.get(file.type) ||
    (isVideo ? ALLOWED_VIDEO_TYPES.get(file.type) : undefined);

  if (!extFromMime) {
    return NextResponse.json(
      {
        error: isVideo
          ? 'Unsupported file type. Use MP4, WebM, MOV, JPEG, PNG, WebP, or AVIF.'
          : 'Unsupported image type. Use JPEG, PNG, WebP, or AVIF.',
      },
      { status: 400 }
    );
  }

  const maxSize = ALLOWED_VIDEO_TYPES.has(file.type) ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (file.size > maxSize) {
    return NextResponse.json(
      { error: `File exceeds limit (${Math.round(maxSize / 1024 / 1024)} MB).` },
      { status: 400 }
    );
  }

  const uploadDir = path.join(process.cwd(), 'public', 'uploads', folder);
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const safeFilename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${extFromMime}`;
  const fullPath = path.join(uploadDir, safeFilename);
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(fullPath, buffer);

  return NextResponse.json({
    url: `/uploads/${folder}/${safeFilename}`,
    filename: safeFilename,
    originalFilename: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
  });
}
