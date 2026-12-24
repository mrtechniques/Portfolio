import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getCentralSession } from '@home/lib/central/auth';
import {
  DRIVE_OAUTH_STATE_COOKIE,
  DRIVE_SCOPES,
  getDriveRedirectUri,
  isDriveOAuthConfigured,
} from '@media/lib/admin/driveClient';

export async function GET(req: NextRequest) {
  const session = await getCentralSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  if (!isDriveOAuthConfigured()) {
    return NextResponse.json(
      {
        error:
          'Google Drive OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local.',
      },
      { status: 400 }
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!;
  const redirectUri = getDriveRedirectUri(req.nextUrl.origin);
  const state = crypto.randomBytes(24).toString('hex');

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: DRIVE_SCOPES,
    access_type: 'offline',
    prompt: 'consent select_account',
    include_granted_scopes: 'true',
    state,
  });

  const url = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  const res = NextResponse.json({ url });
  res.cookies.set(DRIVE_OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 10,
  });
  return res;
}
