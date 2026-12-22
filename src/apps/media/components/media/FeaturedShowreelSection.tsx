'use client';

import { useState } from 'react';
import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { Play, ArrowUpRight, RotateCcw } from 'lucide-react';
import { ShowreelConfig } from '@media/types/media';
import { aspectRatioToCss } from '@media/lib/media/utils';

interface FeaturedShowreelSectionProps {
  showreel: ShowreelConfig | null;
}

export default function FeaturedShowreelSection({
  showreel,
}: FeaturedShowreelSectionProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  if (!showreel) return null;

  const canPlayInline =
    Boolean(showreel.playbackUrl) &&
    (showreel.playbackType === 'native-video' ||
      showreel.playbackType === 'youtube-embed' ||
      showreel.playbackType === 'vimeo-embed' ||
      showreel.playbackType === 'instagram-embed');

  return (
    <section
      id="showreel"
      className="relative py-24 sm:py-32 bg-[#08080b] border-t border-[#f4f1ea]/[0.06] scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.5 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
        >
          <div className="space-y-3">
            <h2 className="font-display font-normal text-4xl sm:text-5xl text-[#f4f1ea] tracking-wide">
              Showreel
            </h2>
            {showreel.subtitle && (
              <p className="font-serif-editorial italic text-lg sm:text-xl text-[#f4f1ea]/60 max-w-xl leading-relaxed">
                {showreel.subtitle}
              </p>
            )}
          </div>

          {isPlaying && (
            <button
              type="button"
              onClick={() => setIsPlaying(false)}
              className="btn-editorial-link w-fit"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Preview</span>
            </button>
          )}
        </motion.div>

        <div className="overflow-hidden rounded-[2px] border border-[#f4f1ea]/[0.08] bg-zinc-950">
          <div
            className="relative w-full bg-black overflow-hidden"
            style={{ aspectRatio: aspectRatioToCss(showreel.aspectRatio) }}
          >
            {isPlaying && canPlayInline ? (
              showreel.playbackType === 'native-video' ? (
                <video
                  src={showreel.playbackUrl}
                  controls
                  autoPlay
                  playsInline
                  poster={showreel.thumbnailUrl}
                  className="w-full h-full object-contain bg-black"
                />
              ) : (
                <iframe
                  src={showreel.playbackUrl}
                  title={showreel.title}
                  className="w-full h-full border-0"
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  loading="lazy"
                />
              )
            ) : (
              <div className="group relative w-full h-full">
                <Image
                  src={showreel.thumbnailUrl}
                  alt={showreel.title}
                  fill
                  sizes="(max-width: 1280px) 100vw, 1200px"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#08080b]/85 via-black/20 to-black/20" />

                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4">
                  {canPlayInline ? (
                    <button
                      type="button"
                      onClick={() => setIsPlaying(true)}
                      aria-label={`Play ${showreel.title}`}
                      className="btn-editorial-icon !w-16 !h-16 sm:!w-20 sm:!h-20 !bg-[#f4f1ea]/12 hover:!bg-[#f4f1ea] hover:!text-[#08080b]"
                    >
                      <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current translate-x-0.5" />
                    </button>
                  ) : showreel.externalUrl ? (
                    <a
                      href={showreel.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-editorial-primary group"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Watch Reel</span>
                      <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </a>
                  ) : null}
                </div>
              </div>
            )}
          </div>

          <div className="px-6 py-6 sm:px-8 sm:py-7 flex flex-col md:flex-row md:items-end justify-between gap-6 border-t border-[#f4f1ea]/[0.06] bg-[#08080b]">
            <div className="space-y-2 max-w-2xl">
              <h3 className="font-display font-normal text-xl sm:text-2xl text-[#f4f1ea] tracking-wide">
                {showreel.title}
              </h3>
              <p className="font-serif-editorial text-base sm:text-lg text-[#f4f1ea]/60 leading-relaxed">
                {showreel.description}
              </p>
            </div>
            {showreel.duration && (
              <span className="text-xs tracking-[0.2em] uppercase text-[#f4f1ea]/45 shrink-0 tabular-nums">
                {showreel.duration}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
