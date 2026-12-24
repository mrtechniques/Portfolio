import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import crypto from 'crypto';
import { getCentralSession } from '@home/lib/central/auth';
async function getAdminSession() { const s = await getCentralSession(); return s ? { userId: 'central-owner', email: s.username + '@mrtechniques.local', name: s.username, role: s.role, exp: s.exp } : null; }
import { readCmsDb, writeCmsDb, appendAuditLog } from '@media/lib/admin/db';
import { MediaEventRecord } from '@media/types/admin';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = readCmsDb();
  const events = [...db.events]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((evt) => ({
      ...evt,
      photoCount: db.photos.filter((p) => p.eventId === evt.id).length,
      videoCount: db.videos.filter((v) => v.eventId === evt.id).length,
    }));

  return NextResponse.json({ events });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: Partial<MediaEventRecord>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (!body.title?.trim()) {
    return NextResponse.json({ error: 'Event title is required.' }, { status: 400 });
  }

  const db = readCmsDb();
  const now = new Date().toISOString();
  const slug = body.title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const record: MediaEventRecord = {
    id: `evt-${crypto.randomBytes(5).toString('hex')}`,
    title: body.title.trim(),
    slug: slug || `event-${Date.now()}`,
    description: body.description?.trim() || '',
    date: body.date?.trim() || String(new Date().getFullYear()),
    location: body.location?.trim(),
    coverUrl: body.coverUrl?.trim(),
    status: 'draft',
    collections: body.collections || [],
    sortOrder: db.events.length + 1,
    createdAt: now,
    updatedAt: now,
  };

  db.events.push(record);
  appendAuditLog(db, {
    actorEmail: session.email,
    action: 'event.created',
    entityType: 'event',
    entityId: record.id,
    summary: `Created event "${record.title}".`,
  });
  writeCmsDb(db);
  return NextResponse.json({ event: record }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { event?: Partial<MediaEventRecord> & { id: string } };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (!body.event?.id) {
    return NextResponse.json({ error: 'Event ID is required.' }, { status: 400 });
  }

  const db = readCmsDb();
  const idx = db.events.findIndex((e) => e.id === body.event!.id);
  if (idx === -1) return NextResponse.json({ error: 'Event not found.' }, { status: 404 });

  const updated = {
    ...db.events[idx],
    ...body.event,
    updatedAt: new Date().toISOString(),
  };
  db.events[idx] = updated;

  // Keep eventName synchronized on attached photos
  db.photos.forEach((p) => {
    if (p.eventId === updated.id) p.eventName = updated.title;
  });

  appendAuditLog(db, {
    actorEmail: session.email,
    action: 'event.updated',
    entityType: 'event',
    entityId: updated.id,
    summary: `Updated event "${updated.title}" (${updated.status}).`,
  });
  writeCmsDb(db);
  revalidatePath('/');
  return NextResponse.json({ event: updated });
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Event ID is required.' }, { status: 400 });

  const db = readCmsDb();
  const target = db.events.find((e) => e.id === id);
  if (!target) return NextResponse.json({ error: 'Event not found.' }, { status: 404 });

  db.events = db.events.filter((e) => e.id !== id);
  db.photos.forEach((p) => {
    if (p.eventId === id) {
      p.eventId = undefined;
      p.eventName = undefined;
    }
  });
  appendAuditLog(db, {
    actorEmail: session.email,
    action: 'event.deleted',
    entityType: 'event',
    entityId: id,
    summary: `Deleted event "${target.title}".`,
  });
  writeCmsDb(db);
  revalidatePath('/');
  return NextResponse.json({ ok: true });
}
