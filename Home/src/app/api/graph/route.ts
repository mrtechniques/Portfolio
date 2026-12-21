import { NextResponse } from 'next/server';
import { getPublicGraph } from '@/lib/graphStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  const data = getPublicGraph();
  return NextResponse.json(data, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
