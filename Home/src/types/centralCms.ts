export type CmsScope = 'home' | 'software' | 'media' | 'common';
export type SiteKey = 'home' | 'software' | 'media';
export type AdminRole = 'owner' | 'editor';

export interface SiteOverride {
  brandName?: string;
  tagline?: string;
  bio?: string;
  email?: string;
  seoTitle?: string;
  seoDescription?: string;
}

export interface SharedSocialLink {
  id: string;
  platform: 'instagram' | 'github' | 'linkedin' | 'youtube' | 'twitter' | 'website' | 'email';
  label: string;
  url: string;
  handle?: string;
  enabled: boolean;
  useInHome: boolean;
  useInSoftware: boolean;
  useInMedia: boolean;
}

export interface CommonDataDocument {
  version: number;
  updatedAt: string;
  identity: {
    brandName: string;
    fullName: string;
    tagline: string;
    bio: string;
    profileImageUrl: string;
    logoUrl: string;
    resumeUrl: string;
    location: string;
    useInHome: boolean;
    useInSoftware: boolean;
    useInMedia: boolean;
  };
  contact: {
    email: string;
    phone: string;
    whatsappNumber: string;
    useInHome: boolean;
    useInSoftware: boolean;
    useInMedia: boolean;
  };
  socials: SharedSocialLink[];
  destinations: {
    homeUrl: string;
    softwareUrl: string;
    mediaUrl: string;
  };
  seo: {
    defaultTitle: string;
    defaultDescription: string;
    ogImageUrl: string;
    useInHome: boolean;
    useInSoftware: boolean;
    useInMedia: boolean;
  };
  overrides: {
    home: SiteOverride;
    software: SiteOverride;
    media: SiteOverride;
  };
}

export interface AssetReference {
  scope: CmsScope;
  label: string;
  field: string;
}

export interface CentralAsset {
  id: string;
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  folder: 'general' | 'branding' | 'home' | 'software' | 'media';
  alt: string;
  tags: string[];
  uploadedAt: string;
  uploadedBy: string;
  references: AssetReference[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: AdminRole;
  scope: CmsScope | 'assets' | 'auth' | 'publishing';
  action: string;
  summary: string;
  details?: string;
}

export interface ScopeMeta {
  scope: CmsScope;
  hasDraftChanges: boolean;
  isPublished: boolean;
  draftUpdatedAt: string | null;
  draftUpdatedBy: string | null;
  publishedAt: string | null;
  publishedBy: string | null;
  versionCount: number;
}

export interface VersionSnapshotMeta {
  id: string;
  scope: CmsScope;
  createdAt: string;
  createdBy: string;
  kind: 'publish' | 'manual' | 'restore';
  sizeBytes: number;
}

export interface CentralOverviewResponse {
  scopes: Record<CmsScope, ScopeMeta>;
  counts: {
    homeNodes: number;
    homeEdges: number;
    softwareProjects: number;
    softwareSkills: number;
    mediaPhotos: number;
    mediaVideos: number;
    mediaReels: number;
    commonSocials: number;
    assetsTotal: number;
    pendingPublishes: number;
  };
  recentAudit: AuditLogEntry[];
  recentAssets: CentralAsset[];
  storagePath: string;
  googleOAuthConfigured: boolean;
}
