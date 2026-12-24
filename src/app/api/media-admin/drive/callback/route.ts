import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getCentralSession } from '@home/lib/central/auth';
import { appendAuditLog } from '@home/lib/central/store';
import {
  DRIVE_OAUTH_STATE_COOKIE,
  DRIVE_SCOPES,
  getDriveRedirectUri,
  readEncryptedDriveTokens,
  saveEncryptedDriveTokens,
} from '@media/lib/admin/driveClient';

function clearState(res: NextResponse) {
  res.cookies.set(DRIVE_OAUTH_STATE_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
}

export async function GET(req: NextRequest) {
  const session = await getCentralSession();
  if (!session) {
    return clearState(NextResponse.redirect(new URL('/admin', req.url)));
  }

  if (req.nextUrl.searchParams.get('error')) {
    return clearState(NextResponse.redirect(new URL('/admin/media?drive_error=cancelled', req.url)));
  }

  const code = req.nextUrl.searchParams.get('code');
  const queryState = req.nextUrl.searchParams.get('state') || '';
  const cookieState = req.cookies.get(DRIVE_OAUTH_STATE_COOKIE)?.value || '';

  const a = Buffer.from(queryState);
  const b = Buffer.from(cookieState);
  if (!code || !queryState || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return clearState(NextResponse.redirect(new URL('/admin/media?drive_error=state_mismatch', req.url)));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = getDriveRedirectUri(req.nextUrl.origin);

  if (!clientId || !clientSecret) {
    return clearState(NextResponse.redirect(new URL('/admin/media?drive_error=oauth_config', req.url)));
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return clearState(NextResponse.redirect(new URL('/admin/media?drive_error=token_exchange', req.url)));
    }

    const tokenData = (await tokenRes.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in: number;
      scope?: string;
    };

    let email: string | undefined;
    try {
      const infoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      if (infoRes.ok) {
        const info = (await infoRes.json()) as { email?: string };
        email = info.email;
      }
    } catch {
      // optional
    }

    // Preserve previous refresh_token if Google omits it on reconnect
    const prev = readEncryptedDriveTokens();
    saveEncryptedDriveTokens({
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token || prev?.refresh_token,
      expiry_date: Date.now() + tokenData.expires_in * 1000,
      connectedEmail: email || prev?.connectedEmail,
      scope: tokenData.scope || DRIVE_SCOPES,
      updatedAt: new Date().toISOString(),
    });

    appendAuditLog({
      actor: session.username,
      role: session.role,
      scope: 'media',
      action: 'drive_connected',
      summary: `Connected persistent Google Drive${email ? ` (${email})` : ''}`,
    });

    return clearState(NextResponse.redirect(new URL('/admin/media?drive_connected=1', req.url)));
  } catch {
    return clearState(NextResponse.redirect(new URL('/admin/media?drive_error=callback_failed', req.url)));
  }
}
