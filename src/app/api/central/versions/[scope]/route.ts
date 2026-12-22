import { NextRequest, NextResponse } from 'next/server';
import { getCentralSession, verifyCsrfOrigin } from '@home/lib/central/auth';
import {
  isValidScope,
  listVersionSnapshots,
  restoreVersionSnapshot,
} from '@home/lib/central/store';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ scope: string }> }
) {
  const session = await getCentralSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { scope } = await context.params;
  if (!isValidScope(scope)) {
    return NextResponse.json({ error: 'Invalid scope' }, { status: 400 });
  }

  return NextResponse.json({ scope, versions: listVersionSnapshots(scope) });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ scope: string }> }
) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'CSRF validation failed' }, { status: 403 });
  }
  const session = await getCentralSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { scope } = await context.params;
  if (!isValidScope(scope)) {
    return NextResponse.json({ error: 'Invalid scope' }, { status: 400 });
  }

  const body = (await req.json().catch(() => ({}))) as { versionId?: string };
  if (!body.versionId) {
    return NextResponse.json({ error: 'Missing versionId' }, { status: 400 });
  }

  const restored = restoreVersionSnapshot(scope, body.versionId, session.username, session.role);
  if (!restored) {
    return NextResponse.json({ error: 'Version not found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, scope, ...restored });
}
