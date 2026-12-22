import { MediaPortfolioData, MediaProviderType } from '@media/types/media';
import { SAMPLE_MEDIA_DATA } from './sample-data';
import { readCmsDb } from '@media/lib/admin/db';

/**
 * Media Provider Abstraction Layer
 *
 * Reads published records directly from the persistent CMS database (`data/cms-db.json`).
 * Only items with `status === 'published'` are ever exposed to the public website.
 * Falls back safely to local sample data only if the DB cannot be read during static analysis.
 */
export interface MediaContentProvider {
  readonly name: MediaProviderType;
  getPortfolioData(): Promise<MediaPortfolioData>;
}

class PersistentCmsMediaProvider implements MediaContentProvider {
  readonly name: MediaProviderType = 'local';

  async getPortfolioData(): Promise<MediaPortfolioData> {
    try {
      const db = readCmsDb();

      const photoCategories = [...db.photoCategories]
        .filter((c) => c.enabled)
        .sort((a, b) => a.sortOrder - b.sortOrder);

      const photos = [...db.photos]
        .filter((p) => p.status === 'published')
        .sort((a, b) => a.sortOrder - b.sortOrder);

      const videoCategories = [...db.videoCategories]
        .filter((c) => c.enabled)
        .sort((a, b) => a.sortOrder - b.sortOrder);

      const videos = [...db.videos]
        .filter((v) => v.status === 'published')
        .sort((a, b) => a.sortOrder - b.sortOrder);

      const reels = [...db.reels]
        .filter((r) => r.status === 'published')
        .sort((a, b) => a.sortOrder - b.sortOrder);

      const navigation = [...db.siteContent.navigation]
        .filter((n) => n.enabled)
        .sort((a, b) => a.sortOrder - b.sortOrder);

      const socialLinks = [...db.siteContent.socialLinks]
        .filter((s) => s.enabled)
        .sort((a, b) => a.sortOrder - b.sortOrder);

      const sections = [...SAMPLE_MEDIA_DATA.sections]
        .filter((s) => s.enabled)
        .sort((a, b) => a.sortOrder - b.sortOrder);

      return {
        providerSource: 'local',
        isUsingSampleData: photos.every((p) => p.isSampleData),
        brandName: db.siteContent.heroTitle || db.siteContent.brandName,
        brandSubtitle: db.siteContent.brandSubtitle,
        heroBgUrl: db.siteContent.heroBgUrl || SAMPLE_MEDIA_DATA.heroBgUrl,
        logoUrl: db.siteContent.logoUrl || SAMPLE_MEDIA_DATA.logoUrl,
        sections,
        navigation,
        showreel: SAMPLE_MEDIA_DATA.showreel,
        photoCategories,
        photos,
        videoCategories,
        videos,
        videoArcSettings: db.siteContent.videoArcSettings || {
          curve: 1,
          split: 1,
          parallax: 1,
        },
        about: db.siteContent.about,
        instagram: {
          ...SAMPLE_MEDIA_DATA.instagram,
          profileHandle: db.siteContent.contact.instagramHandle,
          profileUrl: `https://instagram.com/${db.siteContent.contact.instagramHandle}`,
          posts: reels,
        },
        socialLinks,
        contact: {
          ...db.siteContent.contact,
          whatsappNumber:
            db.siteContent.contact.whatsappNumber || SAMPLE_MEDIA_DATA.contact.whatsappNumber,
        },
      };
    } catch {
      return SAMPLE_MEDIA_DATA;
    }
  }
}

export async function getMediaPortfolioData(): Promise<MediaPortfolioData> {
  const provider: MediaContentProvider = new PersistentCmsMediaProvider();
  return provider.getPortfolioData();
}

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
