import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import crypto from 'crypto';
import { getCentralSession } from '@home/lib/central/auth';
async function getAdminSession() { const s = await getCentralSession(); return s ? { userId: 'central-owner', email: s.username + '@mrtechniques.local', name: s.username, role: s.role, exp: s.exp } : null; }
import { readCmsDb, writeCmsDb, appendAuditLog } from '@media/lib/admin/db';
import { AdminPhotoRecord } from '@media/types/admin';
import { MediaPublishStatus } from '@media/types/media';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = readCmsDb();
  const photos = [...db.photos].sort((a, b) => a.sortOrder - b.sortOrder);
  return NextResponse.json({
    photos,
    categories: db.photoCategories,
    events: db.events,
  });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: Partial<AdminPhotoRecord>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (!body.url || !body.title?.trim()) {
    return NextResponse.json({ error: 'Title and image URL are required.' }, { status: 400 });
  }

  const db = readCmsDb();
  const now = new Date().toISOString();
  const maxOrder = db.photos.reduce((m, p) => Math.max(m, p.sortOrder), 0);
  const matchedEvent = body.eventId ? db.events.find((e) => e.id === body.eventId) : undefined;

  // Enforce Draft-first workflow on creation unless explicitly requested by admin
  const initialStatus: MediaPublishStatus = 'draft';

  const record: AdminPhotoRecord = {
    id: `ph-${crypto.randomBytes(6).toString('hex')}`,
    provider: body.provider || 'direct-upload',
    externalId: body.externalId,
    status: initialStatus,
    sortOrder: maxOrder + 1,
    isFeatured: Boolean(body.isFeatured),
    isSampleData: false,
    title: body.title.trim(),
    category: body.category || 'Editorial',
    eventId: matchedEvent?.id,
    eventName: matchedEvent?.title,
    collectionId: body.collectionId,
    url: body.url,
    thumbnailUrl: body.thumbnailUrl || body.url,
    alt: body.alt?.trim() || body.title.trim(),
    caption: body.caption?.trim() || '',
    description: body.description?.trim() || '',
    width: Number(body.width) || 1400,
    height: Number(body.height) || 1050,
    location: body.location?.trim(),
    year: body.year?.trim() || String(new Date().getFullYear()),
    camera: body.camera?.trim(),
    lens: body.lens?.trim(),
    originalFilename: body.originalFilename,
    fileSizeBytes: Number(body.fileSizeBytes) || 0,
    createdAt: now,
    updatedAt: now,
  };

  db.photos.push(record);
  appendAuditLog(db, {
    actorEmail: session.email,
    action: 'photo.created',
    entityType: 'photo',
    entityId: record.id,
    summary: `Added photograph "${record.title}" as Draft.`,
  });
  writeCmsDb(db);
  return NextResponse.json({ photo: record }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: {
    mode?: 'update' | 'reorder' | 'bulk-status';
    photo?: Partial<AdminPhotoRecord> & { id: string };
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
    db.photos.forEach((p) => {
      const nextOrder = orderMap.get(p.id);
      if (nextOrder !== undefined) {
        p.sortOrder = nextOrder;
        p.updatedAt = now;
      }
    });
    appendAuditLog(db, {
      actorEmail: session.email,
      action: 'photo.reordered',
      entityType: 'photo',
      summary: `Reordered ${body.orderedIds.length} photographs.`,
    });
    writeCmsDb(db);
    revalidatePath('/');
    return NextResponse.json({ ok: true });
  }

  if (body.mode === 'bulk-status' && Array.isArray(body.ids) && body.status) {
    if (!['draft', 'published', 'archived'].includes(body.status)) {
      return NextResponse.json({ error: 'Invalid status.' }, { status: 400 });
    }
    let count = 0;
    db.photos.forEach((p) => {
      if (body.ids!.includes(p.id)) {
        p.status = body.status!;
        p.updatedAt = now;
        count++;
      }
    });
    appendAuditLog(db, {
      actorEmail: session.email,
      action: `photo.bulk_${body.status}`,
      entityType: 'photo',
      summary: `Set ${count} photographs to ${body.status}.`,
    });
    writeCmsDb(db);
    revalidatePath('/');
    return NextResponse.json({ ok: true, count });
  }

  if (body.photo?.id) {
    const idx = db.photos.findIndex((p) => p.id === body.photo!.id);
    if (idx === -1) return NextResponse.json({ error: 'Photo not found.' }, { status: 404 });

    const existing = db.photos[idx];
    const matchedEvent = body.photo.eventId
      ? db.events.find((e) => e.id === body.photo!.eventId)
      : undefined;

    db.photos[idx] = {
      ...existing,
      ...body.photo,
      eventId: body.photo.eventId === '' ? undefined : matchedEvent?.id ?? existing.eventId,
      eventName: body.photo.eventId === '' ? undefined : matchedEvent?.title ?? existing.eventName,
      updatedAt: now,
    };

    appendAuditLog(db, {
      actorEmail: session.email,
      action: 'photo.updated',
      entityType: 'photo',
      entityId: existing.id,
      summary: `Updated photograph "${db.photos[idx].title}" (${db.photos[idx].status}).`,
    });
    writeCmsDb(db);
    revalidatePath('/');
    return NextResponse.json({ photo: db.photos[idx] });
  }

  return NextResponse.json({ error: 'Unsupported update payload.' }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Photo ID is required.' }, { status: 400 });

  const db = readCmsDb();
  const target = db.photos.find((p) => p.id === id);
  if (!target) return NextResponse.json({ error: 'Photo not found.' }, { status: 404 });

  db.photos = db.photos.filter((p) => p.id !== id);
  appendAuditLog(db, {
    actorEmail: session.email,
    action: 'photo.deleted',
    entityType: 'photo',
    entityId: id,
    summary: `Deleted photograph "${target.title}".`,
  });
  writeCmsDb(db);
  revalidatePath('/');
  return NextResponse.json({ ok: true });
}
