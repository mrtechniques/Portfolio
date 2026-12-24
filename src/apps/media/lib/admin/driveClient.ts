import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export const DRIVE_OAUTH_STATE_COOKIE = 'mr_drive_oauth_state';
export const DRIVE_SCOPES =
  'https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/userinfo.email';

export interface DriveTokenRecord {
  access_token: string;
  refresh_token?: string;
  expiry_date: number;
  connectedEmail?: string;
  scope?: string;
  updatedAt: string;
}

interface EncryptedEnvelope {
  v: 1;
  iv: string;
  tag: string;
  ciphertext: string;
  connectedEmail?: string;
  scope?: string;
  updatedAt: string;
}

const IS_SERVERLESS = Boolean(process.env.VERCEL);
const DATA_DIR = IS_SERVERLESS ? '/tmp/mr-media-drive' : path.join(process.cwd(), 'data');
const ENCRYPTED_TOKENS_PATH = path.join(DATA_DIR, 'drive-tokens.enc.json');
const LEGACY_TOKENS_PATH = path.join(process.cwd(), 'data', 'drive-tokens.json');

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function getEncryptionKey(): Buffer {
  const raw =
    process.env.DRIVE_TOKEN_ENCRYPTION_KEY ||
    process.env.HOME_SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    'mr-techniques-drive-dev-encryption-key-change-in-production';
  return crypto.createHash('sha256').update(raw).digest();
}

function encryptPayload(data: DriveTokenRecord): EncryptedEnvelope {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plaintext = Buffer.from(JSON.stringify(data), 'utf-8');
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    v: 1,
    iv: iv.toString('base64url'),
    tag: tag.toString('base64url'),
    ciphertext: ciphertext.toString('base64url'),
    connectedEmail: data.connectedEmail,
    scope: data.scope,
    updatedAt: data.updatedAt,
  };
}

function decryptPayload(env: EncryptedEnvelope): DriveTokenRecord | null {
  try {
    const key = getEncryptionKey();
    const iv = Buffer.from(env.iv, 'base64url');
    const tag = Buffer.from(env.tag, 'base64url');
    const ciphertext = Buffer.from(env.ciphertext, 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return JSON.parse(plaintext.toString('utf-8')) as DriveTokenRecord;
  } catch {
    return null;
  }
}

export function saveEncryptedDriveTokens(record: DriveTokenRecord): void {
  ensureDir(DATA_DIR);
  const envelope = encryptPayload(record);
  const tmp = `${ENCRYPTED_TOKENS_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(envelope, null, 2), 'utf-8');
  fs.renameSync(tmp, ENCRYPTED_TOKENS_PATH);
}

export function readEncryptedDriveTokens(): DriveTokenRecord | null {
  if (fs.existsSync(ENCRYPTED_TOKENS_PATH)) {
    try {
      const env = JSON.parse(fs.readFileSync(ENCRYPTED_TOKENS_PATH, 'utf-8')) as EncryptedEnvelope;
      if (env && env.v === 1 && env.ciphertext && env.iv && env.tag) {
        return decryptPayload(env);
      }
    } catch {
      return null;
    }
  }
  // One-time transparent read from legacy unencrypted file if present (never writes back unencrypted)
  if (fs.existsSync(LEGACY_TOKENS_PATH)) {
    try {
      const raw = JSON.parse(fs.readFileSync(LEGACY_TOKENS_PATH, 'utf-8')) as Partial<DriveTokenRecord>;
      if (raw.access_token || raw.refresh_token) {
        return {
          access_token: raw.access_token || '',
          refresh_token: raw.refresh_token,
          expiry_date: raw.expiry_date || 0,
          connectedEmail: raw.connectedEmail,
          updatedAt: new Date().toISOString(),
        };
      }
    } catch {
      return null;
    }
  }
  return null;
}

export function deleteDriveTokens(): void {
  if (fs.existsSync(ENCRYPTED_TOKENS_PATH)) {
    try {
      fs.unlinkSync(ENCRYPTED_TOKENS_PATH);
    } catch {
      // ignore
    }
  }
  if (fs.existsSync(LEGACY_TOKENS_PATH) && !IS_SERVERLESS) {
    try {
      fs.unlinkSync(LEGACY_TOKENS_PATH);
    } catch {
      // ignore
    }
  }
}

export function getRootFolderId(): string | null {
  const id = (process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID || '').trim();
  return id.length > 0 ? id : null;
}

export function getDriveRedirectUri(origin: string): string {
  return (
    process.env.GOOGLE_DRIVE_REDIRECT_URI ||
    process.env.GOOGLE_REDIRECT_URI ||
    `${origin}/api/media-admin/drive/callback`
  );
}

export function isDriveOAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function isValidDriveId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{8,120}$/.test(id);
}

export interface AccessTokenResult {
  accessToken: string | null;
  connectedEmail?: string;
  needsReconnect: boolean;
  reason?: string;
}

/**
 * Returns a valid Drive access token, automatically refreshing via the encrypted refresh token when expired.
 */
export async function getValidDriveAccessToken(): Promise<AccessTokenResult> {
  const tokens = readEncryptedDriveTokens();
  if (!tokens) {
    return { accessToken: null, needsReconnect: false, reason: 'not_connected' };
  }

  if (tokens.access_token && tokens.expiry_date > Date.now() + 60_000) {
    return {
      accessToken: tokens.access_token,
      connectedEmail: tokens.connectedEmail,
      needsReconnect: false,
    };
  }

  if (!tokens.refresh_token) {
    return {
      accessToken: null,
      connectedEmail: tokens.connectedEmail,
      needsReconnect: true,
      reason: 'missing_refresh_token',
    };
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return {
      accessToken: null,
      connectedEmail: tokens.connectedEmail,
      needsReconnect: true,
      reason: 'oauth_not_configured',
    };
  }

  try {
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: tokens.refresh_token,
        grant_type: 'refresh_token',
      }),
    });

    if (!res.ok) {
      return {
        accessToken: null,
        connectedEmail: tokens.connectedEmail,
        needsReconnect: true,
        reason: 'refresh_failed_or_revoked',
      };
    }

    const refreshed = (await res.json()) as { access_token: string; expires_in: number };
    const updated: DriveTokenRecord = {
      ...tokens,
      access_token: refreshed.access_token,
      expiry_date: Date.now() + refreshed.expires_in * 1000,
      updatedAt: new Date().toISOString(),
    };
    saveEncryptedDriveTokens(updated);

    return {
      accessToken: updated.access_token,
      connectedEmail: updated.connectedEmail,
      needsReconnect: false,
    };
  } catch {
    return {
      accessToken: null,
      connectedEmail: tokens.connectedEmail,
      needsReconnect: true,
      reason: 'refresh_network_error',
    };
  }
}

/**
 * Application-level boundary guard: verifies `targetId` is `GOOGLE_DRIVE_ROOT_FOLDER_ID`
 * or a descendant inside its parent chain. Rejects unrelated Drive IDs with false.
 */
export async function isInsideRootFolder(
  accessToken: string,
  targetId: string
): Promise<boolean> {
  const rootId = getRootFolderId();
  if (!rootId) return false;
  if (targetId === rootId) return true;
  if (!isValidDriveId(targetId)) return false;

  let currentId = targetId;
  const visited = new Set<string>();

  for (let depth = 0; depth < 12; depth++) {
    if (visited.has(currentId)) return false;
    visited.add(currentId);

    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(currentId)}?fields=id,parents`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (!res.ok) return false;

    const meta = (await res.json()) as { id?: string; parents?: string[] };
    const parents = meta.parents || [];
    if (parents.includes(rootId)) return true;
    if (parents.length === 0) return false;
    currentId = parents[0];
  }

  return false;
}
