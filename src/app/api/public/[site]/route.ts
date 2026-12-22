import { NextRequest, NextResponse } from 'next/server';
import { readScopePublished, resolveCommonForSite } from '@home/lib/central/store';
import { SiteKey } from '@home/types/centralCms';

const VALID_SITES = new Set<SiteKey>(['home', 'software', 'media']);

/**
 * Read-only public endpoint consumed by Home, Software-Portfolio, and Media-Portfolio.
 * Returns ONLY published data + resolved shared Common Data (with site-specific overrides).
 * Drafts and internal admin fields are NEVER exposed.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ site: string }> }
) {
  const { site } = await context.params;
  if (!VALID_SITES.has(site as SiteKey)) {
    return NextResponse.json({ error: 'Invalid site' }, { status: 400 });
  }

  const siteKey = site as SiteKey;
  const content = readScopePublished(siteKey);
  if (!content) {
    return NextResponse.json(
      { site: siteKey, published: false, data: null, common: resolveCommonForSite(siteKey) },
      {
        status: 200,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  return NextResponse.json(
    {
      site: siteKey,
      published: true,
      data: content,
      common: resolveCommonForSite(siteKey),
    },
    {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store',
      },
    }
  );
}
