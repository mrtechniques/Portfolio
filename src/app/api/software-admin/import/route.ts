import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getCentralSession as isAuthenticated } from '@home/lib/central/auth';
import { writeCms } from '@software/lib/cms/store';
import { SoftwareCmsDocument } from '@software/types/cms';

export async function POST(req: Request) {
  const session = await isAuthenticated();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const incoming = (await req.json()) as SoftwareCmsDocument;
    if (!incoming || !incoming.site || !Array.isArray(incoming.projects)) {
      return NextResponse.json({ error: 'Invalid CMS JSON structure' }, { status: 400 });
    }
    const saved = writeCms(incoming, true);
    revalidatePath('/');
    revalidatePath('/projects');
    return NextResponse.json({ ok: true, data: saved });
  } catch {
    return NextResponse.json({ error: 'Import failed' }, { status: 400 });
  }
}
