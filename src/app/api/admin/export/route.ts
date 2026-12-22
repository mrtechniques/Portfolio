import { NextResponse } from 'next/server';
import { isAuthenticated } from '@home/lib/auth';
import { readGraph } from '@home/lib/graphStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await isAuthenticated();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const data = readGraph();
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(data, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="mr-techniques-network-${stamp}.json"`,
    },
  });
}
