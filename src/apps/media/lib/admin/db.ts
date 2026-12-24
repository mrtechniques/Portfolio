import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  CmsDatabase,
  AuditLogRecord,
  MediaEventRecord,
  DashboardSummary,
} from '@media/types/admin';
import { SAMPLE_MEDIA_DATA } from '@media/lib/media/sample-data';
import { hashPassword } from './auth';

const IS_SERVERLESS = Boolean(process.env.VERCEL);
const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'cms-db.json');
const RUNTIME_DB_DIR = IS_SERVERLESS ? '/tmp/mr-media' : DB_DIR;
const RUNTIME_DB_PATH = path.join(RUNTIME_DB_DIR, 'cms-db.json');
const DRIVE_TOKENS_PATH = path.join(RUNTIME_DB_DIR, 'drive-tokens.json');

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function createInitialSeed(): CmsDatabase {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@mrtechniques.local').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'MrTechniques!2026';
  const { hash, salt } = hashPassword(adminPassword);
  const now = new Date().toISOString();

  // Extract initial events from sample photos
  const eventsMap = new Map<string, MediaEventRecord>();
  let eventOrder = 1;
  for (const photo of SAMPLE_MEDIA_DATA.photos) {
    if (photo.eventId && photo.eventName && !eventsMap.has(photo.eventId)) {
      eventsMap.set(photo.eventId, {
        id: photo.eventId,
        title: photo.eventName,
        slug: photo.eventId,
        description: `Curated media collection for ${photo.eventName}.`,
        date: photo.year || '2025',
        location: photo.location,
        coverUrl: photo.url,
        status: 'published',
        collections: [
          { id: `${photo.eventId}-highlights`, name: 'Highlights', sortOrder: 1 },
        ],
        sortOrder: eventOrder++,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  return {
    version: 1,
    admins: [
      {
        id: 'admin-owner-1',
        email: adminEmail,
        name: 'MR TECHNIQUES Admin',
        role: 'owner',
        passwordHash: hash,
        passwordSalt: salt,
        createdAt: now,
      },
    ],
    photoCategories: SAMPLE_MEDIA_DATA.photoCategories.map((c) => ({ ...c })),
    videoCategories: SAMPLE_MEDIA_DATA.videoCategories.map((c) => ({ ...c })),
    events: Array.from(eventsMap.values()),
    photos: SAMPLE_MEDIA_DATA.photos.map((p) => ({
      ...p,
      createdAt: p.createdAt || now,
      updatedAt: p.updatedAt || now,
    })),
    videos: SAMPLE_MEDIA_DATA.videos.map((v) => ({
      ...v,
      createdAt: v.createdAt || now,
      updatedAt: v.updatedAt || now,
    })),
    reels: SAMPLE_MEDIA_DATA.instagram.posts.map((r, i) => ({
      ...r,
      isFeatured: i === 0,
      createdAt: r.createdAt || now,
      updatedAt: r.updatedAt || now,
    })),
    siteContent: {
      brandName: SAMPLE_MEDIA_DATA.brandName,
      brandSubtitle: SAMPLE_MEDIA_DATA.brandSubtitle,
      heroTitle: SAMPLE_MEDIA_DATA.brandName,
      heroSubtitle: 'Still frames and moving images, composed with quiet precision.',
      heroBgUrl: SAMPLE_MEDIA_DATA.heroBgUrl,
      logoUrl: SAMPLE_MEDIA_DATA.logoUrl,
      about: SAMPLE_MEDIA_DATA.about,
      contact: SAMPLE_MEDIA_DATA.contact,
      socialLinks: SAMPLE_MEDIA_DATA.socialLinks,
      navigation: SAMPLE_MEDIA_DATA.navigation,
    },
    driveSettings: {
      selectedFolders: [],
    },
    auditLogs: [
      {
        id: crypto.randomUUID(),
        actorEmail: 'system',
        action: 'db.initialized',
        entityType: 'settings',
        summary: 'Initialized persistent CMS database from existing Media Portfolio records.',
        createdAt: now,
      },
    ],
  };
}

export function readCmsDb(): CmsDatabase {
  const sourcePath = fs.existsSync(RUNTIME_DB_PATH) ? RUNTIME_DB_PATH : DB_PATH;
  if (!fs.existsSync(sourcePath)) {
    return createInitialSeed();
  }
  const raw = fs.readFileSync(sourcePath, 'utf-8');
  return JSON.parse(raw) as CmsDatabase;
}

export function writeCmsDb(db: CmsDatabase): void {
  ensureDir(RUNTIME_DB_DIR);
  const tmpPath = `${RUNTIME_DB_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, RUNTIME_DB_PATH);
}

export function appendAuditLog(
  db: CmsDatabase,
  entry: Omit<AuditLogRecord, 'id' | 'createdAt'>
): void {
  db.auditLogs.unshift({
    id: crypto.randomUUID(),
    ...entry,
    createdAt: new Date().toISOString(),
  });
  // Retain latest 300 entries
  if (db.auditLogs.length > 300) {
    db.auditLogs = db.auditLogs.slice(0, 300);
  }
}

export function computeDashboardSummary(db: CmsDatabase): DashboardSummary {
  const allItems = [
    ...db.photos.map((p) => ({
      id: p.id,
      type: 'photo' as const,
      title: p.title,
      thumbnailUrl: p.thumbnailUrl || p.url,
      status: p.status,
      size: p.fileSizeBytes || 0,
      createdAt: p.createdAt,
    })),
    ...db.videos.map((v) => ({
      id: v.id,
      type: 'video' as const,
      title: v.title,
      thumbnailUrl: v.thumbnailUrl,
      status: v.status,
      size: v.fileSizeBytes || 0,
      createdAt: v.createdAt,
    })),
    ...db.reels.map((r) => ({
      id: r.id,
      type: 'reel' as const,
      title: r.title,
      thumbnailUrl: r.thumbnailUrl,
      status: r.status,
      size: r.fileSizeBytes || 0,
      createdAt: r.createdAt,
    })),
  ];

  const published = allItems.filter((i) => i.status === 'published').length;
  const drafts = allItems.filter((i) => i.status === 'draft').length;
  const archived = allItems.filter((i) => i.status === 'archived').length;
  const storageBytes = allItems.reduce((sum, i) => sum + i.size, 0);

  const recentUploads = [...allItems]
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    .slice(0, 6)
    .map(({ id, type, title, thumbnailUrl, status, createdAt }) => ({
      id,
      type,
      title,
      thumbnailUrl,
      status,
      createdAt,
    }));

  return {
    totals: {
      photos: db.photos.length,
      videos: db.videos.length,
      reels: db.reels.length,
      events: db.events.length,
      published,
      drafts,
      archived,
      storageBytes,
    },
    recentUploads,
    recentLogs: db.auditLogs.slice(0, 12),
  };
}

// Private server-side Google Drive token storage (never sent to client!)
export interface StoredDriveTokens {
  access_token?: string;
  refresh_token?: string;
  expiry_date?: number;
  connectedEmail?: string;
}

export function readDriveTokens(): StoredDriveTokens | null {
  ensureDir(DB_DIR);
  if (!fs.existsSync(DRIVE_TOKENS_PATH)) return null;
  try {
    return JSON.parse(fs.readFileSync(DRIVE_TOKENS_PATH, 'utf-8')) as StoredDriveTokens;
  } catch {
    return null;
  }
}

export function writeDriveTokens(tokens: StoredDriveTokens): void {
  ensureDir(DB_DIR);
  const tmpPath = `${DRIVE_TOKENS_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(tokens, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DRIVE_TOKENS_PATH);
}

export function clearDriveTokens(): void {
  if (fs.existsSync(DRIVE_TOKENS_PATH)) {
    fs.unlinkSync(DRIVE_TOKENS_PATH);
  }
}
