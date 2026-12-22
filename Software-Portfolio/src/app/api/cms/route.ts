import { NextResponse } from 'next/server';
import { getPublicCms } from '@/lib/cms/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(getPublicCms(), {
    headers: { 'Cache-Control': 'no-store' },
  });
}
