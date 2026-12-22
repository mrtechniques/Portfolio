'use client';

import { useCallback } from 'react';
import ScrollIntro from '@media/components/intro/ScrollIntro';
import MediaNavigation from '@media/components/media/MediaNavigation';
import SonyCameraHero from '@media/components/media/SonyCameraHero';
import FeaturedShowreelSection from '@media/components/media/FeaturedShowreelSection';
import PhotographyGallerySection from '@media/components/media/PhotographyGallerySection';
import VideographyPortfolioSection from '@media/components/media/VideographyPortfolioSection';
import MediaAboutSection from '@media/components/media/MediaAboutSection';
import InstagramShowcaseSection from '@media/components/media/InstagramShowcaseSection';
import MediaContactSection from '@media/components/media/MediaContactSection';
import MediaFooter from '@media/components/media/MediaFooter';
import { MediaPortfolioData, MediaSectionId } from '@media/types/media';

interface MediaPortfolioClientProps {
  data: MediaPortfolioData;
}

export default function MediaPortfolioClient({ data }: MediaPortfolioClientProps) {
  const handleReplayIntro = useCallback(() => {
    const introEl = document.getElementById('intro-sequence');
    if (introEl) {
      introEl.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const renderSection = (sectionId: MediaSectionId) => {
    switch (sectionId) {
      case 'showreel':
        return <FeaturedShowreelSection key="showreel" showreel={data.showreel} />;
      case 'photography':
        return (
          <PhotographyGallerySection
            key="photography"
            categories={data.photoCategories}
            photos={data.photos}
          />
        );
      case 'videography':
        return (
          <VideographyPortfolioSection
            key="videography"
            categories={data.videoCategories}
            videos={data.videos}
            arcSettings={data.videoArcSettings}
          />
        );
      case 'about':
        return <MediaAboutSection key="about" about={data.about} />;
      case 'instagram':
        return <InstagramShowcaseSection key="instagram" instagram={data.instagram} />;
      case 'contact':
        return <MediaContactSection key="contact" contact={data.contact} />;
      default:
        return null;
    }
  };

  const heroQuote =
    data.about.quote && !data.about.quote.startsWith('[Editable')
      ? data.about.quote
      : 'Still frames and moving images, composed with quiet precision.';

  return (
    <main className="relative min-h-screen bg-[#08080b] text-[#f4f1ea] overflow-x-clip">
      {/* Preserved MR TECHNIQUES Scroll-Driven Cinematic Intro (Unchanged) */}
      <ScrollIntro
        containerHeight="320vh"
        frameCount={190}
        skipTargetId="media-home"
      />

      {/* Minimal Editorial Navigation */}
      <MediaNavigation
        brandName={data.brandName}
        brandSubtitle={data.brandSubtitle}
        logoUrl={data.logoUrl}
        navItems={data.navigation}
      />

      {/* Media Portfolio Content Flow (no z-index here so fullscreen modals stack above nav) */}
      <div id="media-home" className="relative scroll-mt-0">
        {/* Interactive Sony Alpha Camera Control Cover / Hero */}
        <SonyCameraHero
          brandName={data.brandName}
          quote={heroQuote}
          heroBgUrl={data.heroBgUrl}
          logoUrl={data.logoUrl}
        />

        {/* Dynamically Ordered Media Sections */}
        {data.sections.map((section) => renderSection(section.id))}

        {/* Minimal Footer */}
        <MediaFooter
          brandName={data.brandName}
          brandSubtitle={data.brandSubtitle}
          logoUrl={data.logoUrl}
          navItems={data.navigation}
          email={data.contact.email}
          instagramHandle={data.contact.instagramHandle}
          onReplayIntro={handleReplayIntro}
        />
      </div>
    </main>
  );
}
