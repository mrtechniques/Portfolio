'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Play, X, ArrowUpRight } from 'lucide-react';
import { MediaVideoProject, VideoCategoryConfig } from '@/types/media';
import { aspectRatioToCss } from '@/lib/media/utils';

interface VideographyPortfolioSectionProps {
  categories: VideoCategoryConfig[];
  videos: MediaVideoProject[];
}

export default function VideographyPortfolioSection({
  categories,
  videos,
}: VideographyPortfolioSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeVideo, setActiveVideo] = useState<MediaVideoProject | null>(null);
  const [shouldPlayModalVideo, setShouldPlayModalVideo] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const filteredVideos =
    selectedCategory === 'All'
      ? videos
      : videos.filter((v) => v.category === selectedCategory);

  useEffect(() => {
    if (!activeVideo) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveVideo(null);
        setShouldPlayModalVideo(false);
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('media-fullscreen-open');
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.classList.remove('media-fullscreen-open');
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
      className="relative py-24 sm:py-32 bg-[#08080b] border-t border-[#f4f1ea]/[0.06] scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <header className="max-w-2xl mb-14 space-y-4">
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
          className="flex flex-wrap items-center gap-x-7 gap-y-3 pb-6 mb-12 border-b border-[#f4f1ea]/[0.08]"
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

        {/* Mixed Aspect-Ratio Video Grid */}
        <div className="columns-1 md:columns-2 gap-8 space-y-8">
          {filteredVideos.map((video, idx) => (
            <motion.article
              key={video.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.2) }}
              className="group break-inside-avoid"
            >
              <button
                type="button"
                onClick={() => openProject(video)}
                aria-label={`Open ${video.title}`}
                className="relative block w-full overflow-hidden rounded-[2px] bg-zinc-950 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#f4f1ea]"
                style={{ aspectRatio: aspectRatioToCss(video.aspectRatio) }}
              >
                <Image
                  src={video.thumbnailUrl}
                  alt={video.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  loading="lazy"
                  className="object-cover transition-[transform,filter] duration-500 ease-out group-hover:scale-[1.03] group-hover:blur-[2px] opacity-90"
                />
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/45 transition-colors duration-400" />

                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="btn-editorial-icon !w-14 !h-14 !bg-black/45 group-hover:!bg-[#f4f1ea] group-hover:!text-[#08080b]">
                    <Play className="w-5 h-5 fill-current translate-x-0.5" />
                  </span>
                </div>

                {video.duration && (
                  <span className="absolute bottom-3 right-4 text-[10px] tracking-[0.18em] text-[#f4f1ea]/85 tabular-nums">
                    {video.duration}
                  </span>
                )}
              </button>

              <div className="pt-4 space-y-1.5">
                <div className="flex items-baseline justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => openProject(video)}
                    className="text-left font-display font-normal text-xl text-[#f4f1ea] hover:text-white transition-colors cursor-pointer"
                  >
                    {video.title}
                  </button>
                  <span className="text-[10px] tracking-[0.18em] uppercase text-[#f4f1ea]/45 shrink-0">
                    {video.category}
                  </span>
                </div>
                <p className="font-serif-editorial text-base text-[#f4f1ea]/60 line-clamp-2 leading-relaxed">
                  {video.description}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>

      {/* Editorial Video Details Modal */}
      <AnimatePresence>
        {activeVideo && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={activeVideo.title}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-8 bg-[#050507]/96 backdrop-blur-md"
            onClick={closeProject}
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 12 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-[#0b0b0f] border border-[#f4f1ea]/12 rounded-[2px] shadow-2xl"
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
