'use client';

import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Play, X, ArrowUpRight } from 'lucide-react';
import { MediaVideoProject, VideoArcSettings, VideoCategoryConfig } from '@media/types/media';
import { aspectRatioToCss } from '@media/lib/media/utils';
import { useMediaViewerLock } from '@media/lib/media/scrollLock';
import { ArcGallery, type ArcItem } from '@media/components/ui/arc-gallery';

interface VideographyPortfolioSectionProps {
  categories: VideoCategoryConfig[];
  videos: MediaVideoProject[];
  arcSettings?: VideoArcSettings;
}

export default function VideographyPortfolioSection({
  categories,
  videos,
  arcSettings = { curve: 1, split: 1, parallax: 1 },
}: VideographyPortfolioSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeVideo, setActiveVideo] = useState<MediaVideoProject | null>(null);
  const [shouldPlayModalVideo, setShouldPlayModalVideo] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const filteredVideos = useMemo(
    () =>
      selectedCategory === 'All'
        ? videos
        : videos.filter((v) => v.category === selectedCategory),
    [selectedCategory, videos]
  );

  const arcItems: ArcItem[] = useMemo(
    () =>
      filteredVideos.map((v) => ({
        image: v.thumbnailUrl,
        title: v.title,
        caption: v.description || `${v.category}${v.duration ? ` · ${v.duration}` : ''}`,
      })),
    [filteredVideos]
  );

  useMediaViewerLock(Boolean(activeVideo));

  useEffect(() => {
    if (!activeVideo) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveVideo(null);
        setShouldPlayModalVideo(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeVideo]);

  const openProject = (video: MediaVideoProject) => {
    setActiveVideo(video);
    setShouldPlayModalVideo(false);
  };

  const closeProject = () => {
    setActiveVideo(null);
    setShouldPlayModalVideo(false);
  };

  const canPlayInline = (video: MediaVideoProject) =>
    Boolean(video.playbackUrl) &&
    (video.playbackType === 'native-video' ||
      video.playbackType === 'youtube-embed' ||
      video.playbackType === 'vimeo-embed' ||
      video.playbackType === 'instagram-embed');

  return (
    <section
      id="videography"
      className="relative py-20 sm:py-24 bg-[#08080b] border-t border-[#f4f1ea]/[0.06] scroll-mt-20 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <header className="max-w-2xl mb-10 space-y-4">
          <h2 className="font-display font-normal text-4xl sm:text-5xl text-[#f4f1ea] tracking-wide">
            Videography
          </h2>
          <p className="font-serif-editorial italic text-lg sm:text-xl text-[#f4f1ea]/60 leading-relaxed">
            Motion studies, films, and commissions in their intended framing.
          </p>
        </header>

        {/* Category Underline Tabs */}
        <div
          role="tablist"
          aria-label="Filter videography by category"
          className="flex flex-wrap items-center gap-x-7 gap-y-3 pb-5 mb-4 border-b border-[#f4f1ea]/[0.08]"
        >
          {categories.map((cat) => {
            const count =
              cat.slug === 'All'
                ? videos.length
                : videos.filter((v) => v.category === cat.slug).length;
            const isActive = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`relative pb-1.5 text-xs tracking-[0.16em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                  isActive ? 'text-white font-medium' : 'text-[#f4f1ea]/55 hover:text-[#f4f1ea]'
                }`}
              >
                <span>{cat.label}</span>
                <span className="ml-1.5 text-[10px] text-[#f4f1ea]/35 tabular-nums">
                  {count}
                </span>
                {isActive && (
                  <motion.span
                    layoutId="videoCategoryUnderline"
                    transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.25 }}
                    className="absolute left-0 right-0 bottom-0 h-px bg-[#f4f1ea]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive WebGL2 ArcGallery Video Showcase */}
      {arcItems.length > 0 ? (
        <div className="w-full relative mt-2">
          <ArcGallery
            key={`${selectedCategory}-${arcItems.length}`}
            items={arcItems}
            curve={arcSettings.curve}
            split={arcSettings.split}
            parallax={arcSettings.parallax}
            ratio={1.48}
            accent="#f4f1ea"
            ink="rgba(244,241,234,0.62)"
            titleWeight={400}
            captionWeight={300}
            heightClassName="h-[68svh] sm:h-[74svh] min-h-[420px] max-h-[760px]"
            onSelectItem={(idx) => {
              const chosen = filteredVideos[idx];
              if (chosen) openProject(chosen);
            }}
            cursor={
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#f4f1ea] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#08080b] shadow-[0_16px_36px_-12px_rgba(0,0,0,0.75)]">
                Play
              </span>
            }
          >
            <div className="pointer-events-none absolute inset-x-0 top-5 mx-auto max-w-7xl px-5 sm:px-8 flex items-center justify-between">
              <span className="text-[10px] tracking-[0.22em] uppercase text-[#f4f1ea]/40">
                Scroll or drag to browse · Click to watch
              </span>
              <span className="text-[10px] tracking-[0.2em] uppercase text-[#f4f1ea]/35 tabular-nums">
                {filteredVideos.length} {filteredVideos.length === 1 ? 'film' : 'films'}
              </span>
            </div>
          </ArcGallery>
        </div>
      ) : (
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 text-center">
          <p className="font-serif-editorial italic text-xl text-[#f4f1ea]/55">
            No videos in this category yet.
          </p>
        </div>
      )}

      {/* Editorial Video Details & Playback Modal */}
      <AnimatePresence>
        {activeVideo && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={activeVideo.title}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-8 bg-[#050507]/96 backdrop-blur-md overscroll-none"
            onClick={closeProject}
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 12 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl max-h-[92vh] overflow-y-auto overscroll-contain bg-[#0b0b0f] border border-[#f4f1ea]/12 rounded-[2px] shadow-2xl"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-[#f4f1ea]/[0.08]">
                <span className="text-[10px] tracking-[0.2em] uppercase text-[#f4f1ea]/55">
                  {activeVideo.category} · {activeVideo.aspectRatio}
                </span>
                <button
                  type="button"
                  onClick={closeProject}
                  aria-label="Close video details"
                  className="btn-editorial-glass !py-1.5 !px-3"
                >
                  <span>Close</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div
                className="relative w-full bg-black max-h-[60vh] mx-auto overflow-hidden"
                style={{ aspectRatio: aspectRatioToCss(activeVideo.aspectRatio) }}
              >
                {shouldPlayModalVideo && canPlayInline(activeVideo) ? (
                  activeVideo.playbackType === 'native-video' ? (
                    <video
                      src={activeVideo.playbackUrl}
                      controls
                      autoPlay
                      playsInline
                      poster={activeVideo.thumbnailUrl}
                      className="w-full h-full object-contain bg-black"
                    />
                  ) : (
                    <iframe
                      src={activeVideo.playbackUrl}
                      title={activeVideo.title}
                      className="w-full h-full border-0"
                      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                      allowFullScreen
                    />
                  )
                ) : (
                  <>
                    <Image
                      src={activeVideo.thumbnailUrl}
                      alt={activeVideo.title}
                      fill
                      sizes="100vw"
                      className="object-cover opacity-80"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center p-4">
                      {canPlayInline(activeVideo) ? (
                        <button
                          type="button"
                          onClick={() => setShouldPlayModalVideo(true)}
                          aria-label={`Play ${activeVideo.title}`}
                          className="btn-editorial-icon !w-16 !h-16 !bg-[#f4f1ea]/15 hover:!bg-[#f4f1ea] hover:!text-[#08080b]"
                        >
                          <Play className="w-6 h-6 fill-current translate-x-0.5" />
                        </button>
                      ) : activeVideo.externalUrl ? (
                        <a
                          href={activeVideo.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-editorial-primary group"
                        >
                          <span>Watch External Video</span>
                          <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </a>
                      ) : null}
                    </div>
                  </>
                )}
              </div>

              <div className="p-6 sm:p-8 space-y-4 text-center max-w-2xl mx-auto">
                <h3 className="font-display font-normal text-2xl text-[#f4f1ea]">
                  {activeVideo.title}
                </h3>
                <p className="font-serif-editorial text-lg text-[#f4f1ea]/65 leading-relaxed">
                  {activeVideo.description}
                </p>
                {activeVideo.role && (
                  <p className="text-[11px] tracking-[0.18em] uppercase text-[#f4f1ea]/45 pt-2">
                    {activeVideo.role}
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
