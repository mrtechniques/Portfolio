import { getMediaPortfolioData } from '@media/lib/media/provider';
import PhotographyGallerySection from '@media/components/media/PhotographyGallerySection';
import MediaNavigation from '@media/components/media/MediaNavigation';

export const dynamic = 'force-dynamic';

export default async function MediaPhotographyPage() {
  const data = await getMediaPortfolioData();
  return (
    <main className="min-h-screen bg-[#08080b] text-[#f4f1ea]">
      <MediaNavigation
        brandName={data.brandName}
        brandSubtitle={data.brandSubtitle}
        logoUrl={data.logoUrl}
        navItems={data.navigation}
      />
      <div className="pt-16">
        <PhotographyGallerySection
          categories={data.photoCategories}
          photos={data.photos}
        />
      </div>
    </main>
  );
}
