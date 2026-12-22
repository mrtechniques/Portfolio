'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Menu, X, Sun, Moon, Globe, Camera, Code2 } from 'lucide-react';
import { NavItemConfig } from '@media/types/media';
import { useTheme } from '@media/context/ThemeContext';
import { getIsMediaViewerOpen, subscribeMediaViewer } from '@media/lib/media/scrollLock';
import { MAIN_HOME_URL, MEDIA_PORTFOLIO_URL, SOFTWARE_PORTFOLIO_URL } from '@media/lib/portfolioLinks';

interface MediaNavigationProps {
  brandName: string;
  brandSubtitle: string;
  logoUrl?: string;
  navItems: NavItemConfig[];
}

const AUTO_HIDE_DELAY_MS = 650;
const TOUCH_REVEAL_DELAY_MS = 2200;
const TOP_EDGE_ZONE_PX = 84;

export default function MediaNavigation({
  brandName,
  logoUrl,
  navItems,
}: MediaNavigationProps) {
  const [activeSection, setActiveSection] = useState<string>('');
  const [isScrolled, setIsScrolled] = useState(false);
  const [isInIntro, setIsInIntro] = useState(true);
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false);
  const [isNavVisible, setIsNavVisible] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { theme, toggleTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();

  const hideTimerRef = useRef<number | null>(null);
  const isHoveringHeaderRef = useRef(false);
  const isFocusInsideRef = useRef(false);
  const isInTopZoneRef = useRef(false);
  const isInIntroRef = useRef(true);
  const isFullscreenRef = useRef(false);
  const mobileMenuOpenRef = useRef(false);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleAutoHide = useCallback(
    (delayMs: number = AUTO_HIDE_DELAY_MS) => {
      clearHideTimer();
      if (
        isInIntroRef.current ||
        isFullscreenRef.current ||
        mobileMenuOpenRef.current ||
        isHoveringHeaderRef.current ||
        isFocusInsideRef.current ||
        isInTopZoneRef.current
      ) {
        return;
      }
      hideTimerRef.current = window.setTimeout(() => {
        if (
          !isHoveringHeaderRef.current &&
          !isFocusInsideRef.current &&
          !isInTopZoneRef.current &&
          !mobileMenuOpenRef.current
        ) {
          setIsNavVisible(false);
        }
        hideTimerRef.current = null;
      }, delayMs);
    },
    [clearHideTimer]
  );

  const revealNav = useCallback(
    (autoHideDelay: number = AUTO_HIDE_DELAY_MS) => {
      if (isInIntroRef.current || isFullscreenRef.current) return;
      setIsNavVisible(true);
      scheduleAutoHide(autoHideDelay);
    },
    [scheduleAutoHide]
  );

  // Keep mobile menu ref in sync and manage auto-hide timer
  useEffect(() => {
    mobileMenuOpenRef.current = mobileMenuOpen;
    if (mobileMenuOpen) {
      clearHideTimer();
    } else if (!isInIntroRef.current && !isFullscreenRef.current) {
      scheduleAutoHide(AUTO_HIDE_DELAY_MS);
    }
  }, [mobileMenuOpen, clearHideTimer, scheduleAutoHide]);

  // Synchronize immediately with shared fullscreen viewer state & native Fullscreen API
  useEffect(() => {
    const syncFullscreen = () => {
      const open = getIsMediaViewerOpen();
      isFullscreenRef.current = open;
      setIsFullscreenOpen(open);
      if (open) {
        clearHideTimer();
        setIsNavVisible(false);
        setMobileMenuOpen(false);
      } else if (!isInIntroRef.current) {
        // Restore navbar briefly on exit, then resume auto-hide
        setIsNavVisible(true);
        scheduleAutoHide(AUTO_HIDE_DELAY_MS);
      }
    };

    const unsubscribe = subscribeMediaViewer(syncFullscreen);
    const observer = new MutationObserver(syncFullscreen);
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('fullscreenchange', syncFullscreen);
    syncFullscreen();

    return () => {
      unsubscribe();
      observer.disconnect();
      document.removeEventListener('fullscreenchange', syncFullscreen);
    };
  }, [clearHideTimer, scheduleAutoHide]);

  // Track scroll position, active section, and fast idle auto-hide
  useEffect(() => {
    const handleScroll = () => {
      if (isFullscreenRef.current) return;

      setIsScrolled(window.scrollY > 40);

      const introEl = document.getElementById('intro-sequence');
      const nowInIntro = introEl ? introEl.getBoundingClientRect().bottom > 80 : false;
      const wasInIntro = isInIntroRef.current;
      isInIntroRef.current = nowInIntro;
      setIsInIntro(nowInIntro);

      if (nowInIntro) {
        clearHideTimer();
        setIsNavVisible(false);
      } else if (wasInIntro) {
        // Just exited the intro: show immediately and schedule fast auto-hide
        revealNav(AUTO_HIDE_DELAY_MS);
      } else {
        // Active scrolling: keep visible without flicker and reset idle timer
        revealNav(AUTO_HIDE_DELAY_MS);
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
    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearHideTimer();
    };
  }, [navItems, clearHideTimer, revealNav]);

  // Reveal immediately on pointer approaching top edge (desktop) or tap near top (mobile)
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (isInIntroRef.current || isFullscreenRef.current) return;

      const nearTop = e.clientY <= TOP_EDGE_ZONE_PX;
      if (nearTop) {
        isInTopZoneRef.current = true;
        clearHideTimer();
        setIsNavVisible(true);
      } else if (isInTopZoneRef.current) {
        isInTopZoneRef.current = false;
        scheduleAutoHide(AUTO_HIDE_DELAY_MS);
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (isInIntroRef.current || isFullscreenRef.current) return;
      const touch = e.touches[0];
      if (!touch) return;
      if (touch.clientY <= TOP_EDGE_ZONE_PX) {
        revealNav(TOUCH_REVEAL_DELAY_MS);
      }
    };

    const handleMouseLeaveWindow = () => {
      isInTopZoneRef.current = false;
      isHoveringHeaderRef.current = false;
      scheduleAutoHide(AUTO_HIDE_DELAY_MS);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeaveWindow);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('mouseleave', handleMouseLeaveWindow);
    };
  }, [clearHideTimer, scheduleAutoHide, revealNav]);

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
        scheduleAutoHide(AUTO_HIDE_DELAY_MS);
      }
    },
    [scheduleAutoHide]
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

  const shouldShowHeader = !isInIntro && (isNavVisible || mobileMenuOpen);

  return (
    <>
      <header
        onMouseEnter={() => {
          isHoveringHeaderRef.current = true;
          clearHideTimer();
          if (!isInIntroRef.current && !isFullscreenRef.current) {
            setIsNavVisible(true);
          }
        }}
        onMouseLeave={() => {
          isHoveringHeaderRef.current = false;
          scheduleAutoHide(AUTO_HIDE_DELAY_MS);
        }}
        onFocusCapture={() => {
          isFocusInsideRef.current = true;
          clearHideTimer();
          if (!isInIntroRef.current && !isFullscreenRef.current) {
            setIsNavVisible(true);
          }
        }}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            isFocusInsideRef.current = false;
            scheduleAutoHide(AUTO_HIDE_DELAY_MS);
          }
        }}
        className={`fixed top-0 left-0 right-0 z-50 ${
          prefersReducedMotion
            ? 'transition-none'
            : 'transition-[opacity,transform,background-color,padding] duration-200 ease-out'
        } ${
          shouldShowHeader
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 -translate-y-full pointer-events-none'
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

          {/* Right Cross-Portfolio Switcher + Theme Toggle + Mobile Menu Button */}
          <div className="flex items-center gap-2.5">
            <nav
              aria-label="Cross-portfolio navigation"
              className="hidden md:flex items-center gap-0.5 rounded-full border border-[#f4f1ea]/15 bg-[#08080b]/40 p-0.5 font-sans text-[10px] tracking-[0.16em] uppercase"
            >
              <a
                href={MAIN_HOME_URL}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[#f4f1ea]/65 hover:text-white hover:bg-white/10 transition-colors"
                title="Main MR TECHNIQUES Homepage"
              >
                <Globe className="w-3 h-3" />
                <span>Home</span>
              </a>
              <a
                href={MEDIA_PORTFOLIO_URL}
                aria-current="page"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f4f1ea]/15 text-white border border-[#f4f1ea]/30"
              >
                <Camera className="w-3 h-3" />
                <span>Media</span>
              </a>
              <a
                href={SOFTWARE_PORTFOLIO_URL}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[#f4f1ea]/65 hover:text-cyan-300 hover:bg-cyan-400/10 transition-colors"
                title="Software Engineering & AI/ML Portfolio"
              >
                <Code2 className="w-3 h-3" />
                <span>Software</span>
              </a>
            </nav>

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
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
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
                  transition={{ duration: prefersReducedMotion ? 0 : 0.25, delay: prefersReducedMotion ? 0 : idx * 0.03 }}
                  className="font-display text-3xl sm:text-4xl text-[#f4f1ea] hover:text-white tracking-wide transition-colors"
                >
                  {item.label}
                </motion.a>
              ))}
              <div className="mt-4 pt-6 border-t border-[#f4f1ea]/15 flex items-center gap-2 font-sans text-[11px] tracking-[0.18em] uppercase">
                <a
                  href={MAIN_HOME_URL}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full border border-[#f4f1ea]/20 text-[#f4f1ea]/75 hover:text-white hover:border-[#f4f1ea]/50 transition-colors"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Home</span>
                </a>
                <a
                  href={MEDIA_PORTFOLIO_URL}
                  aria-current="page"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#f4f1ea]/15 border border-[#f4f1ea]/35 text-white"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Media</span>
                </a>
                <a
                  href={SOFTWARE_PORTFOLIO_URL}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full border border-[#f4f1ea]/20 text-[#f4f1ea]/75 hover:text-cyan-300 hover:border-cyan-400/50 transition-colors"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Software</span>
                </a>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
