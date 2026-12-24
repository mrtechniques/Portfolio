import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import crypto from 'crypto';
import { getCentralSession } from '@home/lib/central/auth';
async function getAdminSession() { const s = await getCentralSession(); return s ? { userId: 'central-owner', email: s.username + '@mrtechniques.local', name: s.username, role: s.role, exp: s.exp } : null; }
import { readCmsDb, writeCmsDb, appendAuditLog } from '@media/lib/admin/db';
import { AdminReelRecord } from '@media/types/admin';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = readCmsDb();
  return NextResponse.json({
    reels: [...db.reels].sort((a, b) => a.sortOrder - b.sortOrder),
  });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: Partial<AdminReelRecord>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (!body.title?.trim() || !body.thumbnailUrl?.trim()) {
    return NextResponse.json({ error: 'Title and thumbnail URL are required.' }, { status: 400 });
  }

  const db = readCmsDb();
  const now = new Date().toISOString();
  const maxOrder = db.reels.reduce((m, r) => Math.max(m, r.sortOrder), 0);

  const record: AdminReelRecord = {
    id: `reel-${crypto.randomBytes(6).toString('hex')}`,
    provider: body.provider || 'direct-upload',
    externalId: body.externalId,
    status: 'draft', // Always Draft initially
    sortOrder: maxOrder + 1,
    isFeatured: Boolean(body.isFeatured),
    isSampleData: false,
    title: body.title.trim(),
    caption: body.caption?.trim() || '',
    postUrl: body.postUrl?.trim() || `https://instagram.com/${db.siteContent.contact.instagramHandle}`,
    thumbnailUrl: body.thumbnailUrl.trim(),
    videoUrl: body.videoUrl?.trim(),
    duration: body.duration?.trim(),
    mediaType: body.mediaType || 'reel',
    aspectRatio: '9:16',
    originalFilename: body.originalFilename,
    fileSizeBytes: Number(body.fileSizeBytes) || 0,
    createdAt: now,
    updatedAt: now,
  };

  db.reels.push(record);
  appendAuditLog(db, {
    actorEmail: session.email,
    action: 'reel.created',
    entityType: 'reel',
    entityId: record.id,
    summary: `Added reel "${record.title}" as Draft.`,
  });
  writeCmsDb(db);
  return NextResponse.json({ reel: record }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { reel?: Partial<AdminReelRecord> & { id: string } };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (!body.reel?.id) {
    return NextResponse.json({ error: 'Reel ID is required.' }, { status: 400 });
  }

  const db = readCmsDb();
  const idx = db.reels.findIndex((r) => r.id === body.reel!.id);
  if (idx === -1) return NextResponse.json({ error: 'Reel not found.' }, { status: 404 });

  db.reels[idx] = { ...db.reels[idx], ...body.reel, updatedAt: new Date().toISOString() };
  appendAuditLog(db, {
    actorEmail: session.email,
    action: 'reel.updated',
    entityType: 'reel',
    entityId: db.reels[idx].id,
    summary: `Updated reel "${db.reels[idx].title}" (${db.reels[idx].status}).`,
  });
  writeCmsDb(db);
  revalidatePath('/');
  return NextResponse.json({ reel: db.reels[idx] });
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Reel ID is required.' }, { status: 400 });

  const db = readCmsDb();
  const target = db.reels.find((r) => r.id === id);
  if (!target) return NextResponse.json({ error: 'Reel not found.' }, { status: 404 });

  db.reels = db.reels.filter((r) => r.id !== id);
  appendAuditLog(db, {
    actorEmail: session.email,
    action: 'reel.deleted',
    entityType: 'reel',
    entityId: id,
    summary: `Deleted reel "${target.title}".`,
  });
  writeCmsDb(db);
  revalidatePath('/');
  return NextResponse.json({ ok: true });
}
