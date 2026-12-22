'use client';

import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Play, Layers, Image as ImageIcon } from 'lucide-react';
import { InstagramSectionConfig } from '@media/types/media';
import { aspectRatioToCss } from '@media/lib/media/utils';

interface InstagramShowcaseSectionProps {
  instagram: InstagramSectionConfig;
}

export default function InstagramShowcaseSection({
  instagram,
}: InstagramShowcaseSectionProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="reels"
      className="relative py-24 sm:py-32 bg-[#08080b] border-t border-[#f4f1ea]/[0.06] scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="space-y-3">
            <h2 className="font-display font-normal text-3xl sm:text-5xl text-[#f4f1ea] tracking-wide">
              Reels <span className="font-serif-editorial italic text-[#f4f1ea]/55">&amp; Journal</span>
            </h2>
            <p className="font-serif-editorial text-lg text-[#f4f1ea]/60 max-w-xl leading-relaxed">
              Selected short-form reels and visual notes from @{instagram.profileHandle}.
            </p>
          </div>

          <a
            href={instagram.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-editorial-outline group w-fit shrink-0"
          >
            <span>@{instagram.profileHandle}</span>
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {instagram.posts.map((post, idx) => (
            <motion.a
              key={post.id}
              href={post.postUrl}
              target="_blank"
              rel="noopener noreferrer"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.2) }}
              className="group block"
            >
              <div
                className="relative w-full overflow-hidden rounded-sm bg-zinc-950"
                style={{ aspectRatio: aspectRatioToCss(post.aspectRatio) }}
              >
                <Image
                  src={post.thumbnailUrl}
                  alt={post.title}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-[transform,filter] duration-500 ease-out group-hover:scale-[1.03] group-hover:blur-[2px]"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors duration-400" />

                <div className="absolute top-3 right-3 p-2 rounded-full bg-black/50 backdrop-blur-sm border border-white/15 text-[#f4f1ea]">
                  {post.mediaType === 'reel' ? (
                    <Play className="w-3 h-3 fill-current" />
                  ) : post.mediaType === 'carousel' ? (
                    <Layers className="w-3 h-3" />
                  ) : (
                    <ImageIcon className="w-3 h-3" />
                  )}
                </div>

                <div className="absolute inset-x-0 bottom-0 p-4 flex items-center justify-between opacity-0 group-hover:opacity-100 translate-y-1.5 group-hover:translate-y-0 transition-all duration-300 text-[11px] tracking-[0.16em] uppercase text-white">
                  <span>View</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="pt-3 space-y-1">
                <h3 className="font-display text-base text-[#f4f1ea] group-hover:text-white transition-colors truncate">
                  {post.title}
                </h3>
                {post.caption && (
                  <p className="font-serif-editorial text-sm text-[#f4f1ea]/55 line-clamp-2 leading-snug">
                    {post.caption}
                  </p>
                )}
              </div>
            </motion.a>
          ))}
        </div>
      </div>
    </section>
  );
}
