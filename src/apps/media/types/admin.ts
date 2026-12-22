import {
  MediaPhotoAsset,
  MediaVideoProject,
  MediaPublishStatus,
  NavItemConfig,
  SocialLinkConfig,
  AboutContentConfig,
  ContactConfig,
  InstagramPostItem,
  PhotoCategoryConfig,
  VideoCategoryConfig,
  VideoArcSettings,
} from './media';

export type AdminRole = 'owner' | 'editor';

export interface AdminUserRecord {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
  lastLoginAt?: string;
}

export interface SafeAdminUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  lastLoginAt?: string;
}

export interface EventCollectionItem {
  id: string;
  name: string;
  sortOrder: number;
}

export interface MediaEventRecord {
  id: string;
  title: string;
  slug: string;
  description: string;
  date: string;
  location?: string;
  coverUrl?: string;
  status: MediaPublishStatus;
  collections: EventCollectionItem[];
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPhotoRecord extends MediaPhotoAsset {
  collectionId?: string;
  originalFilename?: string;
  fileSizeBytes?: number;
}

export interface AdminVideoRecord extends MediaVideoProject {
  eventId?: string;
  collectionId?: string;
  originalFilename?: string;
  fileSizeBytes?: number;
}

export interface AdminReelRecord extends InstagramPostItem {
  eventId?: string;
  videoUrl?: string;
  duration?: string;
  isFeatured?: boolean;
  originalFilename?: string;
  fileSizeBytes?: number;
}

export interface SiteContentRecord {
  brandName: string;
  brandSubtitle: string;
  heroTitle: string;
  heroSubtitle: string;
  heroBgUrl?: string;
  logoUrl?: string;
  videoArcSettings?: VideoArcSettings;
  about: AboutContentConfig;
  contact: ContactConfig;
  socialLinks: SocialLinkConfig[];
  navigation: NavItemConfig[];
}

export interface DriveSyncFolder {
  id: string;
  name: string;
  autoSync: boolean;
  lastSyncedAt?: string;
}

export interface DrivePublicSettings {
  connected: boolean;
  configured: boolean;
  connectedEmail?: string;
  selectedFolders: DriveSyncFolder[];
  lastSyncedAt?: string;
}

export interface AuditLogRecord {
  id: string;
  actorEmail: string;
  action: string;
  entityType:
    | 'auth'
    | 'photo'
    | 'video'
    | 'reel'
    | 'event'
    | 'content'
    | 'drive'
    | 'settings';
  entityId?: string;
  summary: string;
  createdAt: string;
}

export interface CmsDatabase {
  version: number;
  admins: AdminUserRecord[];
  photoCategories: PhotoCategoryConfig[];
  videoCategories: VideoCategoryConfig[];
  events: MediaEventRecord[];
  photos: AdminPhotoRecord[];
  videos: AdminVideoRecord[];
  reels: AdminReelRecord[];
  siteContent: SiteContentRecord;
  driveSettings: {
    connectedEmail?: string;
    selectedFolders: DriveSyncFolder[];
    lastSyncedAt?: string;
  };
  auditLogs: AuditLogRecord[];
}

export interface DashboardSummary {
  totals: {
    photos: number;
    videos: number;
    reels: number;
    events: number;
    published: number;
    drafts: number;
    archived: number;
    storageBytes: number;
  };
  recentUploads: {
    id: string;
    type: 'photo' | 'video' | 'reel';
    title: string;
    thumbnailUrl: string;
    status: MediaPublishStatus;
    createdAt?: string;
  }[];
  recentLogs: AuditLogRecord[];
}

export type AdminSectionTab =
  | 'dashboard'
  | 'photography'
  | 'gallery-preview'
  | 'videography'
  | 'reels'
  | 'events'
  | 'content'
  | 'drive'
  | 'storage'
  | 'logs'
  | 'settings';
