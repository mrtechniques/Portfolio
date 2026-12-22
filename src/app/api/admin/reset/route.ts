import { NextResponse } from 'next/server';
import { isAuthenticated } from '@home/lib/auth';
import { resetGraphToSeed } from '@home/lib/graphStore';

export async function POST() {
  const session = await isAuthenticated();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const saved = resetGraphToSeed();
  return NextResponse.json({ ok: true, data: saved });
}
