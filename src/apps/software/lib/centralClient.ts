import { MAIN_HOME_URL } from './portfolioLinks';

export interface CentralCommonPayload {
  identity?: {
    brandName?: string;
    fullName?: string;
    tagline?: string;
    bio?: string;
    profileImageUrl?: string;
    logoUrl?: string;
    resumeUrl?: string;
    location?: string;
  };
  contact?: {
    email?: string;
    phone?: string;
    whatsappNumber?: string;
  };
  socials?: Array<{
    id: string;
    platform: string;
    label: string;
    url: string;
    handle?: string;
  }>;
  destinations?: {
    homeUrl: string;
    softwareUrl: string;
    mediaUrl: string;
  };
  seo?: {
    defaultTitle?: string;
    defaultDescription?: string;
    ogImageUrl?: string;
  };
}

export interface CentralSiteResponse<T = Record<string, unknown>> {
  site: 'home' | 'software' | 'media';
  published: boolean;
  data: T | null;
  common: CentralCommonPayload;
}

/**
 * Fetches published Software Portfolio + resolved Common Data from the centralized Home `/admin` API.
 * Returns null if the central server is unreachable so the local JSON fallback stays active.
 */
export async function fetchCentralSoftwareData<T = Record<string, unknown>>(): Promise<CentralSiteResponse<T> | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(`${MAIN_HOME_URL}/api/public/software`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as CentralSiteResponse<T>;
  } catch {
    return null;
  }
}
