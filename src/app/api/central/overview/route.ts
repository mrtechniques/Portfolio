import { NextResponse } from 'next/server';
import { getCentralSession } from '@home/lib/central/auth';
import { buildOverview } from '@home/lib/central/store';

export async function GET() {
  const session = await getCentralSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const overview = buildOverview();
  return NextResponse.json({ ...overview, session });
}
