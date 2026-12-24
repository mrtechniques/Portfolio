import { NextRequest, NextResponse } from 'next/server';
import { getCentralSession } from '@home/lib/central/auth';
async function getAdminSession() { const s = await getCentralSession(); return s ? { userId: 'central-owner', email: s.username + '@mrtechniques.local', name: s.username, role: s.role, exp: s.exp } : null; }
import { readDriveTokens, writeDriveTokens } from '@media/lib/admin/db';

async function getValidAccessToken(): Promise<string | null> {
  const tokens = readDriveTokens();
  if (!tokens) return null;

  if (tokens.access_token && tokens.expiry_date && tokens.expiry_date > Date.now() + 60_000) {
    return tokens.access_token;
  }

  if (!tokens.refresh_token || !process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return tokens.access_token || null;
  }

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      refresh_token: tokens.refresh_token,
      grant_type: 'refresh_token',
    }),
  });

  if (!res.ok) return null;
  const refreshed = (await res.json()) as { access_token: string; expires_in: number };
  writeDriveTokens({
    ...tokens,
    access_token: refreshed.access_token,
    expiry_date: Date.now() + refreshed.expires_in * 1000,
  });
  return refreshed.access_token;
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const accessToken = await getValidAccessToken();
  if (!accessToken) {
    return NextResponse.json(
      { error: 'Google Drive is not connected yet.' },
      { status: 400 }
    );
  }

  const folderId = req.nextUrl.searchParams.get('folderId') || 'root';
  const query = encodeURIComponent(
    `'${folderId}' in parents and trashed = false and (mimeType = 'application/vnd.google-apps.folder' or mimeType contains 'image/' or mimeType contains 'video/')`
  );
  const fields = encodeURIComponent(
    'files(id, name, mimeType, size, thumbnailLink, modifiedTime, imageMediaMetadata)'
  );

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&pageSize=100&orderBy=folder,name`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (!res.ok) {
    return NextResponse.json({ error: 'Failed to browse Google Drive.' }, { status: 502 });
  }

  const data = await res.json();
  return NextResponse.json({ files: data.files || [] });
}
