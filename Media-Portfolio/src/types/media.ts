/**
 * Shared Media Portfolio Data Models
 *
 * Prepared for Phase 2 centralized Admin Dashboard & multi-portfolio backend
 * (Media Portfolio + Software Portfolio sharing one authentication system).
 *
 * Security notes:
 * - Never store Google OAuth credentials, private Drive tokens, or service
 *   account keys in these models or any client-side code.
 * - Never assume a Google Drive sharing URL is a reliable direct video
 *   playback URL. Use `playbackType` + `playbackUrl` resolved server-side.
 */

export type MediaProviderType =
  | 'local'
  | 'google-drive'
  | 'direct-upload'
  | 'external-url'
  | 'instagram';

export type MediaPublishStatus = 'draft' | 'published' | 'archived';

export type MediaAspectRatio =
  | '16:9'
  | '21:9'
  | '4:3'
  | '3:2'
  | '1:1'
  | '4:5'
  | '9:16';

export type VideoPlaybackType =
  | 'native-video'
  | 'instagram-embed'
  | 'youtube-embed'
  | 'vimeo-embed'
  | 'external-link';

export type MediaSectionId =
  | 'showreel'
  | 'photography'
  | 'videography'
  | 'about'
  | 'instagram'
  | 'contact';

/** Base metadata shared across all manageable media entities */
export interface MediaAssetBase {
  id: string;
  provider: MediaProviderType;
  /** External provider identifier (e.g. Google Drive fileId, IG shortcode) */
  externalId?: string;
  status: MediaPublishStatus;
  sortOrder: number;
  isFeatured?: boolean;
  /** Clearly marks temporary local sample data vs production CMS records */
  isSampleData?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PhotoCategoryConfig {
  id: string;
  slug: string;
  label: string;
  description?: string;
  sortOrder: number;
  enabled: boolean;
}

export interface MediaPhotoAsset extends MediaAssetBase {
  title: string;
  category: string;
  url: string;
  thumbnailUrl?: string;
  alt: string;
  caption?: string;
  description?: string;
  width: number;
  height: number;
  blurDataURL?: string;
  location?: string;
  eventId?: string;
  eventName?: string;
  year?: string;
  camera?: string;
  lens?: string;
  focalLength?: string;
  aperture?: string;
  shutterSpeed?: string;
  iso?: string;
  tags?: string[];
}

export interface VideoCategoryConfig {
  id: string;
  slug: string;
  label: string;
  sortOrder: number;
  enabled: boolean;
}

export interface MediaVideoProject extends MediaAssetBase {
  title: string;
  category: string;
  description: string;
  thumbnailUrl: string;
  aspectRatio: MediaAspectRatio;
  playbackType: VideoPlaybackType;
  /** Server-resolved playable URL or embed URL (never raw private Drive link) */
  playbackUrl?: string;
  /** Optional external link (e.g. Instagram Reel, YouTube, Vimeo) */
  externalUrl?: string;
  duration?: string;
  year?: string;
  location?: string;
  clientLabel?: string;
  role?: string;
  equipment?: string[];
  tags?: string[];
}

export interface ShowreelConfig extends MediaAssetBase {
  badgeLabel: string;
  title: string;
  subtitle?: string;
  description: string;
  thumbnailUrl: string;
  aspectRatio: MediaAspectRatio;
  playbackType: VideoPlaybackType;
  playbackUrl?: string;
  externalUrl?: string;
  duration?: string;
  year?: string;
  specs: { label: string; value: string }[];
}

export interface AboutSkillGroup {
  id: string;
  title: string;
  items: string[];
}

export interface AboutEquipmentGroup {
  id: string;
  category: string;
  description: string;
  items: {
    name: string;
    details: string;
    badge: string;
  }[];
}

export interface AboutContentConfig {
  eyebrow: string;
  heading: string;
  headingMuted: string;
  portraitUrl: string;
  portraitAlt: string;
  quote: string;
  name: string;
  roleLabel: string;
  isPlaceholderCopy?: boolean;
  personalIntro: string;
  photographyExperience: string;
  videographyExperience: string;
  creativeApproach: string;
  skillGroups: AboutSkillGroup[];
  showEquipment?: boolean;
  equipmentGroups: AboutEquipmentGroup[];
}

export interface NavItemConfig {
  id: string;
  label: string;
  href: string;
  sectionId?: string;
  sortOrder: number;
  enabled: boolean;
}

export interface SocialLinkConfig {
  id: string;
  platform: 'instagram' | 'youtube' | 'vimeo' | 'github' | 'email' | 'whatsapp' | 'other';
  label: string;
  handle?: string;
  url: string;
  enabled: boolean;
  sortOrder: number;
}

export interface InstagramPostItem extends MediaAssetBase {
  title: string;
  caption?: string;
  postUrl: string;
  /** Optional official embed URL if enabled in a future integration */
  embedUrl?: string;
  thumbnailUrl: string;
  mediaType: 'image' | 'reel' | 'carousel';
  aspectRatio: MediaAspectRatio;
  postedAt?: string;
}

export interface InstagramSectionConfig {
  eyebrow: string;
  heading: string;
  headingMuted: string;
  description: string;
  profileHandle: string;
  profileUrl: string;
  /** Controls future official embed / Graph API feed mode (never scraping) */
  integrationMode: 'curated-manual' | 'official-embed' | 'graph-api';
  posts: InstagramPostItem[];
}

export interface ContactEnquiryCategory {
  id: string;
  label: string;
  value: string;
}

export interface ContactConfig {
  eyebrow: string;
  heading: string;
  headingAccent: string;
  description: string;
  email: string;
  whatsappNumber?: string;
  instagramHandle: string;
  locationLabel: string;
  availabilityLabel: string;
  categories: ContactEnquiryCategory[];
  /**
   * Null until a real backend API route / mail service is connected.
   * The frontend MUST NOT pretend to submit when this is null.
   */
  formEndpointUrl: string | null;
}

export interface HomepageSectionConfig {
  id: MediaSectionId;
  label: string;
  enabled: boolean;
  sortOrder: number;
}

export interface VideoArcSettings {
  curve: number;
  split: number;
  parallax: number;
}

export interface MediaPortfolioData {
  providerSource: MediaProviderType;
  isUsingSampleData: boolean;
  brandName: string;
  brandSubtitle: string;
  heroBgUrl?: string;
  logoUrl?: string;
  sections: HomepageSectionConfig[];
  navigation: NavItemConfig[];
  showreel: ShowreelConfig | null;
  photoCategories: PhotoCategoryConfig[];
  photos: MediaPhotoAsset[];
  videoCategories: VideoCategoryConfig[];
  videos: MediaVideoProject[];
  videoArcSettings: VideoArcSettings;
  about: AboutContentConfig;
  instagram: InstagramSectionConfig;
  socialLinks: SocialLinkConfig[];
  contact: ContactConfig;
}
