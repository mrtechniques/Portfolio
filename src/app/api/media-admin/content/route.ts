import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getCentralSession } from '@home/lib/central/auth';
async function getAdminSession() { const s = await getCentralSession(); return s ? { userId: 'central-owner', email: s.username + '@mrtechniques.local', name: s.username, role: s.role, exp: s.exp } : null; }
import { readCmsDb, writeCmsDb, appendAuditLog } from '@media/lib/admin/db';
import { SiteContentRecord } from '@media/types/admin';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = readCmsDb();
  return NextResponse.json({ siteContent: db.siteContent });
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { siteContent?: Partial<SiteContentRecord> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (!body.siteContent) {
    return NextResponse.json({ error: 'siteContent payload is required.' }, { status: 400 });
  }

  const db = readCmsDb();
  db.siteContent = {
    ...db.siteContent,
    ...body.siteContent,
    videoArcSettings: body.siteContent.videoArcSettings
      ? {
          curve: Number(body.siteContent.videoArcSettings.curve ?? 1),
          split: Number(body.siteContent.videoArcSettings.split ?? 1),
          parallax: Number(body.siteContent.videoArcSettings.parallax ?? 1),
        }
      : db.siteContent.videoArcSettings,
    about: {
      ...db.siteContent.about,
      ...(body.siteContent.about || {}),
    },
    contact: {
      ...db.siteContent.contact,
      ...(body.siteContent.contact || {}),
    },
  };

  appendAuditLog(db, {
    actorEmail: session.email,
    action: 'content.updated',
    entityType: 'content',
    summary: 'Updated homepage hero, About, contact, or navigation content.',
  });
  writeCmsDb(db);
  revalidatePath('/');
  return NextResponse.json({ siteContent: db.siteContent });
}
