import { NextRequest, NextResponse } from 'next/server';
import { getCentralSession } from '@home/lib/central/auth';
async function getAdminSession() { const s = await getCentralSession(); return s ? { userId: 'central-owner', email: s.username + '@mrtechniques.local', name: s.username, role: s.role, exp: s.exp } : null; }
import { readCmsDb, writeCmsDb, writeDriveTokens, appendAuditLog } from '@media/lib/admin/db';

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.redirect(new URL('/admin/login', req.url));
  }

  const code = req.nextUrl.searchParams.get('code');
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;

  if (!code || !clientId || !clientSecret || !redirectUri) {
    return NextResponse.redirect(new URL('/admin?tab=drive&error=oauth_config', req.url));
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
      return NextResponse.redirect(new URL('/admin?tab=drive&error=token_exchange', req.url));
    }

    const tokenData = (await tokenRes.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in: number;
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
      // Optional user email lookup
    }

    writeDriveTokens({
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      expiry_date: Date.now() + tokenData.expires_in * 1000,
      connectedEmail: email,
    });

    const db = readCmsDb();
    db.driveSettings.connectedEmail = email;
    appendAuditLog(db, {
      actorEmail: session.email,
      action: 'drive.connected',
      entityType: 'drive',
      summary: `Connected Google Drive account${email ? ` (${email})` : ''}.`,
    });
    writeCmsDb(db);

    return NextResponse.redirect(new URL('/admin?tab=drive&connected=1', req.url));
  } catch {
    return NextResponse.redirect(new URL('/admin?tab=drive&error=callback_failed', req.url));
  }
}
