'use client';

import { useCallback } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDownRight } from 'lucide-react';
import ScrollIntro from '@/components/intro/ScrollIntro';
import MediaNavigation from '@/components/media/MediaNavigation';
import FeaturedShowreelSection from '@/components/media/FeaturedShowreelSection';
import PhotographyGallerySection from '@/components/media/PhotographyGallerySection';
import VideographyPortfolioSection from '@/components/media/VideographyPortfolioSection';
import MediaAboutSection from '@/components/media/MediaAboutSection';
import InstagramShowcaseSection from '@/components/media/InstagramShowcaseSection';
import MediaContactSection from '@/components/media/MediaContactSection';
import MediaFooter from '@/components/media/MediaFooter';
import { MediaPortfolioData, MediaSectionId } from '@/types/media';

interface MediaPortfolioClientProps {
  data: MediaPortfolioData;
}

export default function MediaPortfolioClient({ data }: MediaPortfolioClientProps) {
  const prefersReducedMotion = useReducedMotion();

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
        {/* Tight, Balanced Editorial Hero with Customizable Background Portrait */}
        <section className="relative overflow-hidden py-24 sm:py-32 bg-[#08080b]">
          {data.heroBgUrl && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={data.heroBgUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01] select-none pointer-events-none"
              />
              <div className="hero-bg-overlay absolute inset-0 pointer-events-none" />
            </>
          )}

          <div className="hero-bg-content relative z-10 max-w-5xl mx-auto px-5 sm:px-8 w-full text-center">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-6 sm:space-y-7"
            >
              {data.logoUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={data.logoUrl}
                  alt={`${data.brandName} logo`}
                  className="brand-logo-mark h-14 w-14 sm:h-16 sm:w-16 mx-auto object-contain opacity-95"
                />
              )}

              <h1 className="font-display font-normal text-5xl sm:text-7xl lg:text-[5.75rem] tracking-[0.06em] text-[#f4f1ea] leading-[0.98] uppercase">
                {data.brandName}
              </h1>

              <p className="font-serif-editorial italic text-xl sm:text-2xl text-[#f4f1ea]/65 max-w-xl mx-auto leading-relaxed">
                {data.about.quote && !data.about.quote.startsWith('[Editable')
                  ? data.about.quote
                  : 'Still frames and moving images, composed with quiet precision.'}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8 pt-2">
                <a href="#photography" className="btn-editorial-primary group">
                  <span>Photography</span>
                  <ArrowDownRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
                </a>
                <a href="#videography" className="btn-editorial-link">
                  <span>Videography</span>
                </a>
              </div>
            </motion.div>
          </div>
        </section>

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
