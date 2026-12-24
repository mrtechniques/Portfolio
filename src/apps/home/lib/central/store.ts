import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  AdminRole,
  AssetReference,
  AuditLogEntry,
  CentralAsset,
  CentralOverviewResponse,
  CmsScope,
  CommonDataDocument,
  ScopeMeta,
  SiteKey,
  VersionSnapshotMeta,
} from '@home/types/centralCms';
import {
  MAIN_HOME_URL,
  MEDIA_PORTFOLIO_URL,
  SOFTWARE_PORTFOLIO_URL,
} from '@home/lib/portfolioLinks';
import { isGoogleOAuthConfigured } from './auth';

const PORTFOLIO_ROOT = process.cwd();
const IS_SERVERLESS = Boolean(process.env.VERCEL);
export const SHARED_CMS_DIR = process.env.SHARED_CMS_DIR
  ? path.resolve(process.env.SHARED_CMS_DIR)
  : IS_SERVERLESS
  ? '/tmp/shared-cms'
  : path.join(PORTFOLIO_ROOT, 'shared-cms');

const DRAFT_DIR = path.join(SHARED_CMS_DIR, 'draft');
const PUBLISHED_DIR = path.join(SHARED_CMS_DIR, 'published');
const VERSIONS_DIR = path.join(SHARED_CMS_DIR, 'versions');
const META_FILE = path.join(SHARED_CMS_DIR, 'meta.json');
const AUDIT_FILE = path.join(SHARED_CMS_DIR, 'audit-logs.json');
const ASSETS_FILE = path.join(SHARED_CMS_DIR, 'assets.json');
export const UPLOADS_DIR = path.join(SHARED_CMS_DIR, 'uploads');

const ALL_SCOPES: CmsScope[] = ['home', 'software', 'media', 'common'];

interface PersistedMetaMap {
  scopes: Record<CmsScope, Omit<ScopeMeta, 'versionCount'>>;
}

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function atomicWriteJson(filePath: string, data: unknown) {
  ensureDir(path.dirname(filePath));
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmp, filePath);
}

function safeReadJson<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
  } catch {
    return null;
  }
}

function createInitialCommonSeed(): CommonDataDocument {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    identity: {
      brandName: 'MR TECHNIQUES',
      fullName: 'MR TECHNIQUES',
      tagline: 'ENGINEERING × AI × CREATIVITY',
      bio: 'AI/ML engineering student, full-stack software developer, photographer, videographer, and creative director building intelligent digital systems and cinematic visual stories.',
      profileImageUrl: '',
      logoUrl: '',
      resumeUrl: '',
      location: 'India',
      useInHome: true,
      useInSoftware: true,
      useInMedia: true,
    },
    contact: {
      email: 'shajithtt786@gmail.com',
      phone: '',
      whatsappNumber: '+919567272816',
      useInHome: true,
      useInSoftware: true,
      useInMedia: true,
    },
    socials: [
      {
        id: 'soc-instagram',
        platform: 'instagram',
        label: 'Instagram',
        handle: '@mr_techniques',
        url: 'https://instagram.com/mr_techniques',
        enabled: true,
        useInHome: true,
        useInSoftware: false,
        useInMedia: true,
      },
      {
        id: 'soc-github',
        platform: 'github',
        label: 'GitHub',
        handle: 'mrtechniques',
        url: 'https://github.com/mrtechniques',
        enabled: true,
        useInHome: true,
        useInSoftware: true,
        useInMedia: false,
      },
      {
        id: 'soc-linkedin',
        platform: 'linkedin',
        label: 'LinkedIn',
        handle: '',
        url: '',
        enabled: false,
        useInHome: true,
        useInSoftware: true,
        useInMedia: false,
      },
    ],
    destinations: {
      homeUrl: MAIN_HOME_URL,
      softwareUrl: SOFTWARE_PORTFOLIO_URL,
      mediaUrl: MEDIA_PORTFOLIO_URL,
    },
    seo: {
      defaultTitle: 'MR TECHNIQUES — Engineering × AI × Creativity',
      defaultDescription:
        'Central digital identity connecting Software Engineering & AI/ML with Photography & Videography.',
      ogImageUrl: '',
      useInHome: true,
      useInSoftware: true,
      useInMedia: true,
    },
    overrides: {
      home: {},
      software: {},
      media: {},
    },
  };
}

function getSourceSeedFile(scope: CmsScope): string | null {
  if (scope === 'home') return path.join(PORTFOLIO_ROOT, 'data', 'network.json');
  if (scope === 'software') return path.join(PORTFOLIO_ROOT, 'data', 'cms.json');
  if (scope === 'media') return path.join(PORTFOLIO_ROOT, 'data', 'cms-db.json');
  return null;
}

/**
 * Strips sensitive fields (admin password hashes / secrets) from Media seed before storing in shared-cms.
 */
function sanitizeScopePayload(scope: CmsScope, raw: Record<string, unknown>): Record<string, unknown> {
  if (scope === 'media') {
    const copy = { ...raw };
    delete copy.admins;
    delete copy.auditLogs;
    return copy;
  }
  return raw;
}

function defaultMeta(scope: CmsScope, now: string): Omit<ScopeMeta, 'versionCount'> {
  return {
    scope,
    hasDraftChanges: false,
    isPublished: true,
    draftUpdatedAt: now,
    draftUpdatedBy: 'system-seed',
    publishedAt: now,
    publishedBy: 'system-seed',
  };
}

function readMetaMap(): PersistedMetaMap {
  ensureDir(SHARED_CMS_DIR);
  const existing = safeReadJson<PersistedMetaMap>(META_FILE);
  const now = new Date().toISOString();
  if (existing?.scopes) return existing;

  const created: PersistedMetaMap = {
    scopes: {
      home: defaultMeta('home', now),
      software: defaultMeta('software', now),
      media: defaultMeta('media', now),
      common: defaultMeta('common', now),
    },
  };
  atomicWriteJson(META_FILE, created);
  return created;
}

function writeMetaMap(meta: PersistedMetaMap) {
  atomicWriteJson(META_FILE, meta);
}

/**
 * Ensures `shared-cms/` exists and seeds any missing scope non-destructively from existing local JSON files.
 */
export function ensureSharedCmsInitialized() {
  ensureDir(DRAFT_DIR);
  ensureDir(PUBLISHED_DIR);
  ensureDir(VERSIONS_DIR);
  ensureDir(UPLOADS_DIR);

  const meta = readMetaMap();
  let metaDirty = false;
  const now = new Date().toISOString();

  for (const scope of ALL_SCOPES) {
    const draftPath = path.join(DRAFT_DIR, `${scope}.json`);
    const pubPath = path.join(PUBLISHED_DIR, `${scope}.json`);
    ensureDir(path.join(VERSIONS_DIR, scope));

    if (!fs.existsSync(draftPath) || !fs.existsSync(pubPath)) {
      let seedData: Record<string, unknown>;
      if (scope === 'common') {
        seedData = createInitialCommonSeed() as unknown as Record<string, unknown>;
      } else {
        const src = getSourceSeedFile(scope);
        const raw = src ? safeReadJson<Record<string, unknown>>(src) : null;
        seedData = raw ? sanitizeScopePayload(scope, raw) : { version: 1, updatedAt: now };
      }

      if (!fs.existsSync(draftPath)) atomicWriteJson(draftPath, seedData);
      if (!fs.existsSync(pubPath)) atomicWriteJson(pubPath, seedData);

      meta.scopes[scope] = defaultMeta(scope, now);
      metaDirty = true;
    }
  }

  if (metaDirty) {
    writeMetaMap(meta);
  }
  if (!fs.existsSync(AUDIT_FILE)) {
    atomicWriteJson(AUDIT_FILE, []);
  }
  if (!fs.existsSync(ASSETS_FILE)) {
    atomicWriteJson(ASSETS_FILE, []);
  }
}

export function isValidScope(value: string): value is CmsScope {
  return ALL_SCOPES.includes(value as CmsScope);
}

export function getScopeMeta(scope: CmsScope): ScopeMeta {
  ensureSharedCmsInitialized();
  const meta = readMetaMap();
  const vDir = path.join(VERSIONS_DIR, scope);
  const versionCount = fs.existsSync(vDir)
    ? fs.readdirSync(vDir).filter((f) => f.endsWith('.json')).length
    : 0;
  return {
    ...(meta.scopes[scope] || defaultMeta(scope, new Date().toISOString())),
    versionCount,
  };
}

export function readScopeDraft<T = Record<string, unknown>>(scope: CmsScope): T {
  ensureSharedCmsInitialized();
  const data = safeReadJson<T>(path.join(DRAFT_DIR, `${scope}.json`));
  return (data || {}) as T;
}

export function readScopePublished<T = Record<string, unknown>>(scope: CmsScope): T | null {
  ensureSharedCmsInitialized();
  const meta = getScopeMeta(scope);
  if (!meta.isPublished) return null;
  return safeReadJson<T>(path.join(PUBLISHED_DIR, `${scope}.json`));
}

export function saveScopeDraft(
  scope: CmsScope,
  payload: Record<string, unknown>,
  actor: string,
  role: AdminRole
): { data: Record<string, unknown>; meta: ScopeMeta } {
  ensureSharedCmsInitialized();
  const sanitized = sanitizeScopePayload(scope, {
    ...payload,
    updatedAt: new Date().toISOString(),
  });
  atomicWriteJson(path.join(DRAFT_DIR, `${scope}.json`), sanitized);

  const metaMap = readMetaMap();
  const prev = metaMap.scopes[scope] || defaultMeta(scope, new Date().toISOString());
  metaMap.scopes[scope] = {
    ...prev,
    hasDraftChanges: true,
    draftUpdatedAt: new Date().toISOString(),
    draftUpdatedBy: actor,
  };
  writeMetaMap(metaMap);

  appendAuditLog({
    actor,
    role,
    scope,
    action: 'save_draft',
    summary: `Saved draft changes to ${scope.toUpperCase()}`,
  });

  return { data: sanitized, meta: getScopeMeta(scope) };
}

function writeVersionSnapshot(
  scope: CmsScope,
  data: Record<string, unknown>,
  actor: string,
  kind: 'publish' | 'manual' | 'restore'
): VersionSnapshotMeta {
  const dir = path.join(VERSIONS_DIR, scope);
  ensureDir(dir);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const id = `${stamp}-${kind}-${crypto.randomBytes(2).toString('hex')}`;
  const wrapper = {
    meta: {
      id,
      scope,
      createdAt: new Date().toISOString(),
      createdBy: actor,
      kind,
    },
    data,
  };
  const filePath = path.join(dir, `${id}.json`);
  atomicWriteJson(filePath, wrapper);

  // Retain last 20 snapshots per scope
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  if (files.length > 20) {
    files.slice(0, files.length - 20).forEach((old) => {
      try {
        fs.unlinkSync(path.join(dir, old));
      } catch {
        // ignore
      }
    });
  }

  return {
    ...wrapper.meta,
    sizeBytes: fs.statSync(filePath).size,
  };
}

export function listVersionSnapshots(scope: CmsScope): VersionSnapshotMeta[] {
  ensureSharedCmsInitialized();
  const dir = path.join(VERSIONS_DIR, scope);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .reverse()
    .map((file) => {
      const full = path.join(dir, file);
      const parsed = safeReadJson<{ meta?: Omit<VersionSnapshotMeta, 'sizeBytes'> }>(full);
      const sizeBytes = fs.statSync(full).size;
      return {
        id: parsed?.meta?.id || file.replace('.json', ''),
        scope,
        createdAt: parsed?.meta?.createdAt || '',
        createdBy: parsed?.meta?.createdBy || 'unknown',
        kind: parsed?.meta?.kind || 'publish',
        sizeBytes,
      };
    });
}

export function restoreVersionSnapshot(
  scope: CmsScope,
  versionId: string,
  actor: string,
  role: AdminRole
): { data: Record<string, unknown>; meta: ScopeMeta } | null {
  ensureSharedCmsInitialized();
  if (!/^[a-zA-Z0-9_-]+$/.test(versionId)) return null;
  const full = path.join(VERSIONS_DIR, scope, `${versionId}.json`);
  const parsed = safeReadJson<{ data?: Record<string, unknown> }>(full);
  if (!parsed?.data) return null;

  writeVersionSnapshot(scope, readScopeDraft(scope), actor, 'manual');
  const res = saveScopeDraft(scope, parsed.data, actor, role);

  appendAuditLog({
    actor,
    role,
    scope: 'publishing',
    action: 'restore_version',
    summary: `Restored ${scope.toUpperCase()} snapshot ${versionId} into draft`,
  });

  return res;
}

export function publishScope(
  scope: CmsScope,
  actor: string,
  role: AdminRole
): { meta: ScopeMeta; snapshot: VersionSnapshotMeta } {
  ensureSharedCmsInitialized();
  const draft = readScopeDraft<Record<string, unknown>>(scope);
  const now = new Date().toISOString();

  // Snapshot previous published version before overwriting
  const prevPub = safeReadJson<Record<string, unknown>>(path.join(PUBLISHED_DIR, `${scope}.json`));
  const snapshot = writeVersionSnapshot(scope, prevPub || draft, actor, 'publish');

  atomicWriteJson(path.join(PUBLISHED_DIR, `${scope}.json`), {
    ...draft,
    updatedAt: now,
  });

  const metaMap = readMetaMap();
  metaMap.scopes[scope] = {
    scope,
    hasDraftChanges: false,
    isPublished: true,
    draftUpdatedAt: metaMap.scopes[scope]?.draftUpdatedAt || now,
    draftUpdatedBy: metaMap.scopes[scope]?.draftUpdatedBy || actor,
    publishedAt: now,
    publishedBy: actor,
  };
  writeMetaMap(metaMap);

  appendAuditLog({
    actor,
    role,
    scope: 'publishing',
    action: 'publish',
    summary: `Published ${scope.toUpperCase()} live`,
  });

  return { meta: getScopeMeta(scope), snapshot };
}

export function unpublishScope(scope: CmsScope, actor: string, role: AdminRole): ScopeMeta {
  ensureSharedCmsInitialized();
  const metaMap = readMetaMap();
  const prev = metaMap.scopes[scope] || defaultMeta(scope, new Date().toISOString());
  metaMap.scopes[scope] = {
    ...prev,
    isPublished: false,
  };
  writeMetaMap(metaMap);

  appendAuditLog({
    actor,
    role,
    scope: 'publishing',
    action: 'unpublish',
    summary: `Unpublished ${scope.toUpperCase()}`,
  });

  return getScopeMeta(scope);
}

/**
 * Resolves shared Common Data for a specific consuming website applying per-site toggles and overrides.
 */
export function resolveCommonForSite(site: SiteKey): {
  identity?: Partial<CommonDataDocument['identity']>;
  contact?: Partial<CommonDataDocument['contact']>;
  socials: CommonDataDocument['socials'];
  destinations: CommonDataDocument['destinations'];
  seo?: Partial<CommonDataDocument['seo']>;
} {
  const common =
    readScopePublished<CommonDataDocument>('common') ||
    readScopeDraft<CommonDataDocument>('common');

  if (!common || !common.identity) {
    return {
      socials: [],
      destinations: {
        homeUrl: MAIN_HOME_URL,
        softwareUrl: SOFTWARE_PORTFOLIO_URL,
        mediaUrl: MEDIA_PORTFOLIO_URL,
      },
    };
  }

  const useFlag = site === 'home' ? 'useInHome' : site === 'software' ? 'useInSoftware' : 'useInMedia';
  const ov = common.overrides?.[site] || {};

  return {
    identity: common.identity[useFlag]
      ? {
          ...common.identity,
          brandName: ov.brandName || common.identity.brandName,
          tagline: ov.tagline || common.identity.tagline,
          bio: ov.bio || common.identity.bio,
        }
      : undefined,
    contact: common.contact[useFlag]
      ? {
          ...common.contact,
          email: ov.email || common.contact.email,
        }
      : undefined,
    socials: (common.socials || []).filter((s) => s.enabled && s[useFlag]),
    destinations: common.destinations || {
      homeUrl: MAIN_HOME_URL,
      softwareUrl: SOFTWARE_PORTFOLIO_URL,
      mediaUrl: MEDIA_PORTFOLIO_URL,
    },
    seo: common.seo[useFlag]
      ? {
          ...common.seo,
          defaultTitle: ov.seoTitle || common.seo.defaultTitle,
          defaultDescription: ov.seoDescription || common.seo.defaultDescription,
        }
      : undefined,
  };
}

export function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): AuditLogEntry {
  ensureDir(SHARED_CMS_DIR);
  const existing = safeReadJson<AuditLogEntry[]>(AUDIT_FILE) || [];
  const next: AuditLogEntry = {
    id: `log-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  const updated = [next, ...existing].slice(0, 300);
  atomicWriteJson(AUDIT_FILE, updated);
  return next;
}

export function readAuditLogs(scopeFilter?: string, limit = 100): AuditLogEntry[] {
  ensureSharedCmsInitialized();
  const logs = safeReadJson<AuditLogEntry[]>(AUDIT_FILE) || [];
  const filtered =
    scopeFilter && scopeFilter !== 'all'
      ? logs.filter((l) => l.scope === scopeFilter)
      : logs;
  return filtered.slice(0, limit);
}

/**
 * Scans all scopes (draft + published) to discover references to each uploaded asset URL.
 */
function findAssetReferences(url: string): AssetReference[] {
  if (!url) return [];
  const refs: AssetReference[] = [];
  for (const scope of ALL_SCOPES) {
    const draftStr = JSON.stringify(readScopeDraft(scope));
    if (draftStr.includes(url)) {
      refs.push({ scope, label: `${scope.toUpperCase()} (draft)`, field: 'reference' });
    }
  }
  return refs;
}

export function readAssets(): CentralAsset[] {
  ensureSharedCmsInitialized();
  const raw = safeReadJson<Omit<CentralAsset, 'references'>[]>(ASSETS_FILE) || [];
  return raw.map((asset) => ({
    ...asset,
    references: findAssetReferences(asset.url),
  }));
}

export function addAssetRecord(asset: Omit<CentralAsset, 'references'>): CentralAsset {
  ensureSharedCmsInitialized();
  const raw = safeReadJson<Omit<CentralAsset, 'references'>[]>(ASSETS_FILE) || [];
  const updated = [asset, ...raw];
  atomicWriteJson(ASSETS_FILE, updated);
  return { ...asset, references: [] };
}

export function deleteAssetRecord(
  assetId: string,
  actor: string,
  role: AdminRole
): { ok: boolean; error?: string; status?: number } {
  ensureSharedCmsInitialized();
  const raw = safeReadJson<Omit<CentralAsset, 'references'>[]>(ASSETS_FILE) || [];
  const target = raw.find((a) => a.id === assetId);
  if (!target) return { ok: false, error: 'Asset not found', status: 404 };

  const refs = findAssetReferences(target.url);
  if (refs.length > 0) {
    return {
      ok: false,
      error: `Cannot delete: asset is currently used in ${refs.map((r) => r.label).join(', ')}`,
      status: 409,
    };
  }

  const filePath = path.join(UPLOADS_DIR, target.filename);
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      // non-fatal
    }
  }

  atomicWriteJson(
    ASSETS_FILE,
    raw.filter((a) => a.id !== assetId)
  );
  appendAuditLog({
    actor,
    role,
    scope: 'assets',
    action: 'delete_asset',
    summary: `Deleted asset ${target.originalName}`,
  });

  return { ok: true };
}

export function buildOverview(): CentralOverviewResponse {
  ensureSharedCmsInitialized();

  const home = readScopeDraft<{ nodes?: unknown[]; edges?: unknown[] }>('home');
  const sw = readScopeDraft<{ projects?: unknown[]; skills?: unknown[] }>('software');
  const media = readScopeDraft<{ photos?: unknown[]; videos?: unknown[]; reels?: unknown[] }>('media');
  const common = readScopeDraft<CommonDataDocument>('common');
  const assets = readAssets();
  const logs = readAuditLogs('all', 12);

  const scopes: Record<CmsScope, ScopeMeta> = {
    home: getScopeMeta('home'),
    software: getScopeMeta('software'),
    media: getScopeMeta('media'),
    common: getScopeMeta('common'),
  };

  const pendingPublishes = Object.values(scopes).filter((s) => s.hasDraftChanges).length;

  return {
    scopes,
    counts: {
      homeNodes: Array.isArray(home.nodes) ? home.nodes.length : 0,
      homeEdges: Array.isArray(home.edges) ? home.edges.length : 0,
      softwareProjects: Array.isArray(sw.projects) ? sw.projects.length : 0,
      softwareSkills: Array.isArray(sw.skills) ? sw.skills.length : 0,
      mediaPhotos: Array.isArray(media.photos) ? media.photos.length : 0,
      mediaVideos: Array.isArray(media.videos) ? media.videos.length : 0,
      mediaReels: Array.isArray(media.reels) ? media.reels.length : 0,
      commonSocials: Array.isArray(common.socials) ? common.socials.length : 0,
      assetsTotal: assets.length,
      pendingPublishes,
    },
    recentAudit: logs,
    recentAssets: assets.slice(0, 6),
    storagePath: SHARED_CMS_DIR,
    googleOAuthConfigured: isGoogleOAuthConfigured(),
  };
}
