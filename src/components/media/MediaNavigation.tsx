'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Menu, X, Sun, Moon } from 'lucide-react';
import { NavItemConfig } from '@/types/media';
import { useTheme } from '@/context/ThemeContext';

interface MediaNavigationProps {
  brandName: string;
  brandSubtitle: string;
  logoUrl?: string;
  navItems: NavItemConfig[];
}

export default function MediaNavigation({
  brandName,
  logoUrl,
  navItems,
}: MediaNavigationProps) {
  const [activeSection, setActiveSection] = useState<string>('');
  const [isScrolled, setIsScrolled] = useState(false);
  const [isInIntro, setIsInIntro] = useState(true);
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const syncFullscreen = () => {
      setIsFullscreenOpen(
        document.body.classList.contains('media-fullscreen-open') ||
          Boolean(document.fullscreenElement)
      );
    };

    const observer = new MutationObserver(syncFullscreen);
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('fullscreenchange', syncFullscreen);
    syncFullscreen();

    return () => {
      observer.disconnect();
      document.removeEventListener('fullscreenchange', syncFullscreen);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);

      const introEl = document.getElementById('intro-sequence');
      if (introEl) {
        setIsInIntro(introEl.getBoundingClientRect().bottom > 80);
      } else {
        setIsInIntro(false);
      }

      const sectionIds = navItems
        .map((i) => i.sectionId)
        .filter((id): id is string => Boolean(id));

      let matched = '';
      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const el = document.getElementById(sectionIds[i]);
        if (el && el.getBoundingClientRect().top <= 200) {
          matched = sectionIds[i];
          break;
        }
      }
      setActiveSection(matched);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [navItems]);

  const handleNavClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, href: string, sectionId?: string) => {
      if (href.startsWith('#')) {
        e.preventDefault();
        setMobileMenuOpen(false);
        const targetId = sectionId || href.slice(1);
        const target = document.getElementById(targetId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  if (isFullscreenOpen) {
    return null;
  }

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          isInIntro
            ? 'opacity-0 -translate-y-4 pointer-events-none'
            : 'opacity-100 translate-y-0 pointer-events-auto'
        } ${
          isScrolled
            ? 'bg-[#08080b]/88 backdrop-blur-md border-b border-[#f4f1ea]/[0.08] py-4'
            : 'bg-gradient-to-b from-[#08080b]/80 to-transparent py-6'
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between gap-6">
          {/* Brand Logo + Wordmark (transparent, no background box) */}
          <a
            href="#intro-sequence"
            onClick={(e) => handleNavClick(e, '#intro-sequence', 'intro-sequence')}
            className="inline-flex items-center gap-2.5 font-display text-lg sm:text-xl tracking-[0.2em] uppercase text-[#f4f1ea] hover:text-white transition-colors whitespace-nowrap"
          >
            {logoUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={logoUrl}
                alt={`${brandName} logo`}
                className="brand-logo-mark h-7 w-7 object-contain shrink-0"
              />
            )}
            <span>{brandName}</span>
          </a>

          {/* Primary Navigation: INTRO → PHOTOGRAPHY → VIDEOGRAPHY → REELS → ABOUT → CONTACT */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7"
          >
            {navItems.map((item) => {
              const isActive = item.sectionId ? activeSection === item.sectionId : false;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.href, item.sectionId)}
                  className={`relative py-1 text-[11px] font-sans tracking-[0.2em] uppercase transition-colors whitespace-nowrap ${
                    isActive ? 'text-white' : 'text-[#f4f1ea]/65 hover:text-white'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute left-0 right-0 -bottom-0.5 h-px bg-[#f4f1ea] transition-transform duration-300 origin-left ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          {/* Right Theme Toggle + Mobile Menu Button */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} intro`}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} intro`}
              className="btn-editorial-icon !w-9 !h-9"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
            </button>
            <div className="lg:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileMenuOpen}
                className="btn-editorial-icon !w-9 !h-9"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Fullscreen Editorial Menu */}
      <AnimatePresence>
        {mobileMenuOpen && !isInIntro && (
          <motion.div
            key="mobile-editorial-menu"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-40 lg:hidden bg-[#08080b]/97 backdrop-blur-xl flex flex-col justify-center px-8"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col gap-6">
              {navItems.map((item, idx) => (
                <motion.a
                  key={item.id}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.href, item.sectionId)}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.04 }}
                  className="font-display text-3xl sm:text-4xl text-[#f4f1ea] hover:text-white tracking-wide transition-colors"
                >
                  {item.label}
                </motion.a>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
