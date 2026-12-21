import { NextResponse } from 'next/server';
import { isAuthenticated } from '@/lib/auth';
import { writeGraph } from '@/lib/graphStore';
import { GraphDocument } from '@/types/graph';

export async function POST(req: Request) {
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
      return NextResponse.json(
        { error: 'Imported JSON must include intro, visuals, categories, nodes, and edges' },
        { status: 400 }
      );
    }
    const saved = writeGraph(incoming, true);
    return NextResponse.json({ ok: true, data: saved });
  } catch {
    return NextResponse.json({ error: 'Failed to import JSON data' }, { status: 400 });
  }
}
