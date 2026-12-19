import { MediaPortfolioData, MediaProviderType } from '@/types/media';
import { SAMPLE_MEDIA_DATA } from './sample-data';

/**
 * Media Provider Abstraction Layer
 *
 * Decouples the Media Portfolio frontend from Google Drive, direct uploads,
 * or any future database/CMS backend.
 *
 * Architecture guidelines:
 * 1. Keep all provider credentials (OAuth tokens, service account keys, API keys)
 *    strictly on the server inside future server-side adapters.
 * 2. Never pass raw Google Drive sharing links as `<video src>` URLs — Drive
 *    sharing links are not reliable streaming endpoints.
 * 3. In Phase 2+, register a `google-drive` or `database` provider implementing
 *    `MediaContentProvider` and return published records ordered by `sortOrder`.
 */
export interface MediaContentProvider {
  readonly name: MediaProviderType;
  getPortfolioData(): Promise<MediaPortfolioData>;
}

class LocalSampleMediaProvider implements MediaContentProvider {
  readonly name: MediaProviderType = 'local';

  async getPortfolioData(): Promise<MediaPortfolioData> {
    // Filter strictly to enabled sections and published items, ordered by sortOrder
    const sections = [...SAMPLE_MEDIA_DATA.sections]
      .filter((s) => s.enabled)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const navigation = [...SAMPLE_MEDIA_DATA.navigation]
      .filter((n) => n.enabled)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const photoCategories = [...SAMPLE_MEDIA_DATA.photoCategories]
      .filter((c) => c.enabled)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const photos = [...SAMPLE_MEDIA_DATA.photos]
      .filter((p) => p.status === 'published')
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const videoCategories = [...SAMPLE_MEDIA_DATA.videoCategories]
      .filter((c) => c.enabled)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const videos = [...SAMPLE_MEDIA_DATA.videos]
      .filter((v) => v.status === 'published')
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const instagramPosts = [...SAMPLE_MEDIA_DATA.instagram.posts]
      .filter((p) => p.status === 'published')
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const socialLinks = [...SAMPLE_MEDIA_DATA.socialLinks]
      .filter((s) => s.enabled)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return {
      ...SAMPLE_MEDIA_DATA,
      sections,
      navigation,
      photoCategories,
      photos,
      videoCategories,
      videos,
      instagram: {
        ...SAMPLE_MEDIA_DATA.instagram,
        posts: instagramPosts,
      },
      socialLinks,
    };
  }
}

/**
 * Active server-side media provider entrypoint.
 * Future phases can swap this implementation based on server configuration
 * without touching any frontend UI components.
 */
export async function getMediaPortfolioData(): Promise<MediaPortfolioData> {
  const provider: MediaContentProvider = new LocalSampleMediaProvider();
  return provider.getPortfolioData();
}

/**
 * Utility: convert a semantic aspect ratio token to CSS `aspect-ratio` value
 * to reserve space and prevent cumulative layout shift (CLS).
 */
export function aspectRatioToCss(ratio: string): string {
  switch (ratio) {
    case '21:9':
      return '21 / 9';
    case '16:9':
      return '16 / 9';
    case '4:3':
      return '4 / 3';
    case '3:2':
      return '3 / 2';
    case '1:1':
      return '1 / 1';
    case '4:5':
      return '4 / 5';
    case '9:16':
      return '9 / 16';
    default:
      return '16 / 9';
  }
}
