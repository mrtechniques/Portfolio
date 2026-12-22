import { NextRequest, NextResponse } from 'next/server';
import { getCentralSession, verifyCsrfOrigin } from '@home/lib/central/auth';
import {
  getScopeMeta,
  isValidScope,
  readScopeDraft,
  readScopePublished,
  saveScopeDraft,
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

  return NextResponse.json({
    scope,
    meta: getScopeMeta(scope),
    draft: readScopeDraft(scope),
    published: readScopePublished(scope),
  });
}

export async function PUT(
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

  try {
    const body = (await req.json()) as { data?: Record<string, unknown> };
    if (!body?.data || typeof body.data !== 'object' || Array.isArray(body.data)) {
      return NextResponse.json({ error: 'Invalid payload: expected { data: object }' }, { status: 400 });
    }
    const result = saveScopeDraft(scope, body.data, session.username, session.role);
    return NextResponse.json({ ok: true, scope, ...result });
  } catch (err) {
    console.error('[central/scope] Save draft failed:', err);
    return NextResponse.json({ error: 'Failed to save draft' }, { status: 500 });
  }
}
