import { NextResponse } from 'next/server';
import { isAuthenticated } from '@home/lib/auth';
import { readGraph, writeGraph } from '@home/lib/graphStore';
import { GraphDocument } from '@home/types/graph';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await isAuthenticated();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json(readGraph(), {
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function PUT(req: Request) {
  const session = await isAuthenticated();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const incoming = (await req.json()) as GraphDocument;
    if (
      !incoming ||
      !Array.isArray(incoming.nodes) ||
      !Array.isArray(incoming.edges) ||
      !Array.isArray(incoming.categories) ||
      !incoming.intro ||
      !incoming.visuals
    ) {
      return NextResponse.json({ error: 'Invalid graph document structure' }, { status: 400 });
    }

    const saved = writeGraph(incoming, true);
    return NextResponse.json({ ok: true, data: saved });
  } catch {
    return NextResponse.json({ error: 'Failed to save graph data' }, { status: 500 });
  }
}
