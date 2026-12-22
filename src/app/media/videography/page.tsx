import { getMediaPortfolioData } from '@media/lib/media/provider';
import VideographySection from '@media/components/media/VideographySection';
import MediaNavigation from '@media/components/media/MediaNavigation';

export const dynamic = 'force-dynamic';

export default async function MediaVideographyPage() {
  const data = await getMediaPortfolioData();
  return (
    <main className="min-h-screen bg-[#08080b] text-[#f4f1ea]">
      <MediaNavigation
        brandName={data.site.brandName}
        brandSubtitle={data.site.brandSubtitle}
        logoUrl={data.site.logoUrl}
        navItems={data.navigation}
      />
      <div className="pt-16">
        <VideographySection videos={data.videos} categories={data.videoCategories} />
      </div>
    </main>
  );
}
