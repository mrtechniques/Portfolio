'use client';

import { useState, useCallback, useMemo, useRef } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Star } from 'lucide-react';
import { MediaPhotoAsset, PhotoCategoryConfig } from '@media/types/media';
import CurvedLensCarousel from './CurvedLensCarousel';

interface PhotographyGallerySectionProps {
  categories: PhotoCategoryConfig[];
  photos: MediaPhotoAsset[];
}

export default function PhotographyGallerySection({
  categories,
  photos,
}: PhotographyGallerySectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedEvent, setSelectedEvent] = useState<string>('All');
  const [selectedYear, setSelectedYear] = useState<string>('All');
  const [featuredOnly, setFeaturedOnly] = useState<boolean>(false);

  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);

  const lastScrollYRef = useRef<number>(0);
  const triggerRefMap = useRef<Map<string, HTMLButtonElement>>(new Map());
  const prefersReducedMotion = useReducedMotion();

  const availableEvents = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of photos) {
      if (p.eventId && p.eventName) {
        map.set(p.eventId, p.eventName);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [photos]);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const p of photos) {
      if (p.year) years.add(p.year);
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [photos]);

  // Single source of truth driving BOTH the masonry grid and the 3D Curved Lens Carousel
  const filteredPhotos = useMemo(() => {
    return photos.filter((photo) => {
      if (selectedCategory !== 'All' && photo.category !== selectedCategory) return false;
      if (selectedEvent !== 'All' && photo.eventId !== selectedEvent) return false;
      if (selectedYear !== 'All' && photo.year !== selectedYear) return false;
      if (featuredOnly && !photo.isFeatured) return false;
      return true;
    });
  }, [photos, selectedCategory, selectedEvent, selectedYear, featuredOnly]);

  const hasActiveFilters =
    selectedCategory !== 'All' ||
    selectedEvent !== 'All' ||
    selectedYear !== 'All' ||
    featuredOnly;

  const openCarousel = useCallback((photoId: string) => {
    lastScrollYRef.current = window.scrollY;
    setActivePhotoId(photoId);
  }, []);

  const closeCarousel = useCallback((lastPhotoId: string) => {
    setActivePhotoId(null);

    // Wait for shared scroll-lock cleanup to restore exact scrollY before returning focus
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        triggerRefMap.current.get(lastPhotoId)?.focus({ preventScroll: true });
      });
    });
  }, []);

  const clearFilters = () => {
    setSelectedCategory('All');
    setSelectedEvent('All');
    setSelectedYear('All');
    setFeaturedOnly(false);
    setActivePhotoId(null);
  };

  return (
    <section
      id="photography"
      className="relative py-20 sm:py-28 bg-[#08080b] border-t border-[#f4f1ea]/[0.06] scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Editorial Header */}
        <header className="max-w-2xl mb-12 sm:mb-14 space-y-3">
          <h2 className="font-display font-normal text-4xl sm:text-5xl text-[#f4f1ea] tracking-wide">
            Photography
          </h2>
          <p className="font-serif-editorial italic text-lg sm:text-xl text-[#f4f1ea]/60 leading-relaxed">
            Selected frames preserved in their natural proportions.
          </p>
        </header>

        {/* Minimal Filter Controls */}
        <div className="mb-10 sm:mb-12 space-y-5 pb-5 border-b border-[#f4f1ea]/[0.08]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Filter photographs by category"
              className="flex flex-wrap items-center gap-x-6 gap-y-2.5"
            >
              {categories.map((cat) => {
                const count =
                  cat.slug === 'All'
                    ? photos.length
                    : photos.filter((p) => p.category === cat.slug).length;
                const isActive = selectedCategory === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={`relative pb-1.5 text-xs tracking-[0.16em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'text-white font-medium'
                        : 'text-[#f4f1ea]/55 hover:text-[#f4f1ea]'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span className="ml-1.5 text-[10px] text-[#f4f1ea]/35 tabular-nums">
                      {count}
                    </span>
                    {isActive && (
                      <motion.span
                        layoutId="photoCategoryUnderline"
                        transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.25 }}
                        className="absolute left-0 right-0 bottom-0 h-px bg-[#f4f1ea]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-4 text-xs">
              <button
                type="button"
                onClick={() => setFeaturedOnly((prev) => !prev)}
                aria-pressed={featuredOnly}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-[11px] tracking-[0.14em] uppercase transition-colors cursor-pointer ${
                  featuredOnly
                    ? 'bg-[#f4f1ea] text-[#08080b] border-[#f4f1ea] font-medium'
                    : 'bg-transparent text-[#f4f1ea]/75 border-[#f4f1ea]/20 hover:border-[#f4f1ea]/50'
                }`}
              >
                <Star className={`w-3 h-3 ${featuredOnly ? 'fill-[#08080b]' : ''}`} />
                <span>Featured</span>
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="btn-editorial-link text-[11px]"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {(availableEvents.length > 0 || availableYears.length > 1) && (
            <div className="flex flex-wrap items-center gap-5 text-xs text-[#f4f1ea]/55">
              {availableEvents.length > 0 && (
                <label className="flex items-center gap-2.5">
                  <span className="uppercase tracking-[0.16em] text-[10px] text-[#f4f1ea]/40">
                    Collection
                  </span>
                  <select
                    value={selectedEvent}
                    onChange={(e) => setSelectedEvent(e.target.value)}
                    aria-label="Filter by event collection"
                    className="bg-transparent border-b border-[#f4f1ea]/20 text-[#f4f1ea] pb-1 pr-4 text-xs focus:outline-none focus:border-[#f4f1ea] cursor-pointer"
                  >
                    <option value="All" className="bg-[#0e0e12]">All collections</option>
                    {availableEvents.map((evt) => (
                      <option key={evt.id} value={evt.id} className="bg-[#0e0e12]">
                        {evt.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {availableYears.length > 1 && (
                <label className="flex items-center gap-2.5">
                  <span className="uppercase tracking-[0.16em] text-[10px] text-[#f4f1ea]/40">
                    Year
                  </span>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    aria-label="Filter by year"
                    className="bg-transparent border-b border-[#f4f1ea]/20 text-[#f4f1ea] pb-1 pr-4 text-xs focus:outline-none focus:border-[#f4f1ea] cursor-pointer"
                  >
                    <option value="All" className="bg-[#0e0e12]">All years</option>
                    {availableYears.map((yr) => (
                      <option key={yr} value={yr} className="bg-[#0e0e12]">
                        {yr}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <span className="ml-auto text-[11px] text-[#f4f1ea]/40 tabular-nums">
                {filteredPhotos.length} {filteredPhotos.length === 1 ? 'frame' : 'frames'}
              </span>
            </div>
          )}
        </div>

        {/* Pinterest-Inspired Masonry Grid: 2 mobile, 2 tablet, 3 desktop, 4 wide */}
        {filteredPhotos.length === 0 ? (
          <div className="py-24 text-center space-y-5">
            <p className="font-serif-editorial italic text-xl text-[#f4f1ea]/60">
              No photographs match the current selection.
            </p>
            <button type="button" onClick={clearFilters} className="btn-editorial-outline">
              Show all photographs
            </button>
          </div>
        ) : (
          <div className="columns-2 sm:columns-2 lg:columns-3 xl:columns-4 gap-3.5 sm:gap-5 space-y-3.5 sm:space-y-5">
            {filteredPhotos.map((photo, index) => (
              <motion.figure
                key={photo.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45, delay: Math.min(index * 0.03, 0.2) }}
                className="break-inside-avoid"
              >
                <button
                  ref={(el) => {
                    if (el) triggerRefMap.current.set(photo.id, el);
                    else triggerRefMap.current.delete(photo.id);
                  }}
                  type="button"
                  onClick={() => openCarousel(photo.id)}
                  className="group relative block w-full overflow-hidden rounded-[2px] bg-zinc-950 text-left cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#f4f1ea] focus-visible:ring-offset-4 focus-visible:ring-offset-[#08080b]"
                  aria-label={`Open ${photo.title} in 3D curved viewer`}
                >
                  <div
                    className="relative w-full overflow-hidden"
                    style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
                  >
                    <Image
                      src={photo.url}
                      alt={photo.alt || photo.title}
                      fill
                      sizes="(max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                      loading="lazy"
                      className="object-cover transition-[transform,filter] duration-500 ease-out group-hover:scale-[1.03] group-hover:blur-[3px] will-change-transform"
                    />

                    {/* Subtle blur + translucent overlay on hover */}
                    <div className="photo-hover-overlay pointer-events-none absolute inset-0 bg-black/0 group-hover:bg-black/48 transition-colors duration-500 ease-out flex flex-col justify-between p-3.5 sm:p-5">
                      <div className="flex justify-end opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <span className="btn-editorial-glass !py-1 !px-2.5 !text-[10px]">
                          Open
                          <ArrowUpRight className="w-3 h-3" />
                        </span>
                      </div>

                      <div className="translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-400 ease-out space-y-1">
                        <h3 className="font-display font-normal text-base sm:text-lg text-white leading-snug">
                          {photo.title}
                        </h3>
                        {photo.caption && (
                          <p className="font-serif-editorial text-xs sm:text-sm text-[#f4f1ea]/85 line-clamp-2 leading-snug">
                            {photo.caption}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Touch-friendly minimal caption on mobile */}
                  <figcaption className="sm:hidden pt-2 pb-0.5 flex items-baseline justify-between gap-2">
                    <span className="font-display text-xs text-[#f4f1ea] truncate">
                      {photo.title}
                    </span>
                  </figcaption>
                </button>
              </motion.figure>
            ))}
          </div>
        )}
      </div>

      {/* Fullscreen WebGL 3D Curved Lens Carousel */}
      <AnimatePresence>
        {activePhotoId && filteredPhotos.some((p) => p.id === activePhotoId) && (
          <CurvedLensCarousel
            photos={filteredPhotos}
            initialPhotoId={activePhotoId}
            onClose={closeCarousel}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
