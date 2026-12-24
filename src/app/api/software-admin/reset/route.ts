import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getCentralSession as isAuthenticated } from '@home/lib/central/auth';
import { resetCmsToSeed } from '@software/lib/cms/store';

export async function POST() {
  const session = await isAuthenticated();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const saved = resetCmsToSeed();
  revalidatePath('/');
  revalidatePath('/projects');
  return NextResponse.json({ ok: true, data: saved });
}
