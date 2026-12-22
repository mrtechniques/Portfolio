'use client';

import { ArrowUp, RotateCcw } from 'lucide-react';
import { InstagramIcon } from '@media/components/common/Icons';
import { NavItemConfig } from '@media/types/media';

interface MediaFooterProps {
  brandName: string;
  brandSubtitle: string;
  logoUrl?: string;
  navItems: NavItemConfig[];
  email: string;
  instagramHandle: string;
  onReplayIntro: () => void;
}

export default function MediaFooter({
  brandName,
  logoUrl,
  navItems,
  email,
  instagramHandle,
  onReplayIntro,
}: MediaFooterProps) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative bg-[#050507] border-t border-[#f4f1ea]/[0.08] py-14 sm:py-16">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-3 font-display text-2xl tracking-[0.2em] uppercase text-[#f4f1ea]">
              {logoUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={logoUrl}
                  alt={`${brandName} logo`}
                  className="brand-logo-mark h-8 w-8 object-contain shrink-0"
                />
              )}
              <span>{brandName}</span>
            </div>
            <p className="font-serif-editorial italic text-base text-[#f4f1ea]/55">
              Photography &amp; Videography
            </p>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-7">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={item.href}
                className="text-[11px] tracking-[0.2em] uppercase text-[#f4f1ea]/65 hover:text-white transition-colors"
              >
                {item.label}
              </a>
            ))}
            <a
              href={`mailto:${email}`}
              className="text-[11px] tracking-[0.2em] uppercase text-[#f4f1ea]/65 hover:text-white transition-colors"
            >
              Email
            </a>
            <a
              href={`https://instagram.com/${instagramHandle}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="text-[#f4f1ea]/65 hover:text-white transition-colors"
            >
              <InstagramIcon className="w-4 h-4" />
            </a>
          </nav>
        </div>

        <div className="pt-8 border-t border-[#f4f1ea]/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-[11px] tracking-[0.14em] text-[#f4f1ea]/40">
            &copy; {new Date().getFullYear()} {brandName}
          </div>

          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={onReplayIntro}
              className="btn-editorial-link"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Replay Intro</span>
            </button>
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Back to top"
              className="btn-editorial-icon !w-9 !h-9"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
