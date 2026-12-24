import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import crypto from 'crypto';
import { getCentralSession } from '@home/lib/central/auth';
async function getAdminSession() { const s = await getCentralSession(); return s ? { userId: 'central-owner', email: s.username + '@mrtechniques.local', name: s.username, role: s.role, exp: s.exp } : null; }
import { readCmsDb, writeCmsDb, appendAuditLog } from '@media/lib/admin/db';
import { AdminVideoRecord } from '@media/types/admin';
import { MediaPublishStatus } from '@media/types/media';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = readCmsDb();
  return NextResponse.json({
    videos: [...db.videos].sort((a, b) => a.sortOrder - b.sortOrder),
    categories: db.videoCategories,
    events: db.events,
  });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: Partial<AdminVideoRecord>;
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
  const maxOrder = db.videos.reduce((m, v) => Math.max(m, v.sortOrder), 0);

  const record: AdminVideoRecord = {
    id: `vid-${crypto.randomBytes(6).toString('hex')}`,
    provider: body.provider || 'direct-upload',
    externalId: body.externalId,
    status: 'draft', // Always Draft initially
    sortOrder: maxOrder + 1,
    isFeatured: Boolean(body.isFeatured),
    isSampleData: false,
    title: body.title.trim(),
    category: body.category || 'Edits',
    description: body.description?.trim() || '',
    thumbnailUrl: body.thumbnailUrl.trim(),
    aspectRatio: body.aspectRatio || '16:9',
    playbackType: body.playbackType || (body.playbackUrl ? 'native-video' : 'external-link'),
    playbackUrl: body.playbackUrl?.trim(),
    externalUrl: body.externalUrl?.trim(),
    duration: body.duration?.trim(),
    year: body.year?.trim() || String(new Date().getFullYear()),
    location: body.location?.trim(),
    clientLabel: body.clientLabel?.trim(),
    role: body.role?.trim(),
    eventId: body.eventId || undefined,
    originalFilename: body.originalFilename,
    fileSizeBytes: Number(body.fileSizeBytes) || 0,
    createdAt: now,
    updatedAt: now,
  };

  db.videos.push(record);
  appendAuditLog(db, {
    actorEmail: session.email,
    action: 'video.created',
    entityType: 'video',
    entityId: record.id,
    summary: `Added video "${record.title}" as Draft.`,
  });
  writeCmsDb(db);
  return NextResponse.json({ video: record }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: {
    mode?: 'update' | 'reorder' | 'bulk-status';
    video?: Partial<AdminVideoRecord> & { id: string };
    orderedIds?: string[];
    ids?: string[];
    status?: MediaPublishStatus;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const db = readCmsDb();
  const now = new Date().toISOString();

  if (body.mode === 'reorder' && Array.isArray(body.orderedIds)) {
    const orderMap = new Map(body.orderedIds.map((id, idx) => [id, idx + 1]));
    db.videos.forEach((v) => {
      const next = orderMap.get(v.id);
      if (next !== undefined) {
        v.sortOrder = next;
        v.updatedAt = now;
      }
    });
    appendAuditLog(db, {
      actorEmail: session.email,
      action: 'video.reordered',
      entityType: 'video',
      summary: `Reordered ${body.orderedIds.length} videos.`,
    });
    writeCmsDb(db);
    revalidatePath('/');
    return NextResponse.json({ ok: true });
  }

  if (body.video?.id) {
    const idx = db.videos.findIndex((v) => v.id === body.video!.id);
    if (idx === -1) return NextResponse.json({ error: 'Video not found.' }, { status: 404 });

    db.videos[idx] = { ...db.videos[idx], ...body.video, updatedAt: now };
    appendAuditLog(db, {
      actorEmail: session.email,
      action: 'video.updated',
      entityType: 'video',
      entityId: db.videos[idx].id,
      summary: `Updated video "${db.videos[idx].title}" (${db.videos[idx].status}).`,
    });
    writeCmsDb(db);
    revalidatePath('/');
    return NextResponse.json({ video: db.videos[idx] });
  }

  return NextResponse.json({ error: 'Invalid update payload.' }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Video ID is required.' }, { status: 400 });

  const db = readCmsDb();
  const target = db.videos.find((v) => v.id === id);
  if (!target) return NextResponse.json({ error: 'Video not found.' }, { status: 404 });

  db.videos = db.videos.filter((v) => v.id !== id);
  appendAuditLog(db, {
    actorEmail: session.email,
    action: 'video.deleted',
    entityType: 'video',
    entityId: id,
    summary: `Deleted video "${target.title}".`,
  });
  writeCmsDb(db);
  revalidatePath('/');
  return NextResponse.json({ ok: true });
}
