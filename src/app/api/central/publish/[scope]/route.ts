import { NextRequest, NextResponse } from 'next/server';
import { getCentralSession, verifyCsrfOrigin } from '@home/lib/central/auth';
import { isValidScope, publishScope, unpublishScope } from '@home/lib/central/store';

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

  try {
    const body = (await req.json().catch(() => ({}))) as { action?: 'publish' | 'unpublish' };
    if (body.action === 'unpublish') {
      const meta = unpublishScope(scope, session.username, session.role);
      return NextResponse.json({ ok: true, scope, meta });
    }
    const res = publishScope(scope, session.username, session.role);
    return NextResponse.json({ ok: true, scope, ...res });
  } catch (err) {
    console.error('[central/publish] Error:', err);
    return NextResponse.json({ error: 'Publishing failed' }, { status: 500 });
  }
}
