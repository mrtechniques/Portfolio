'use client';

import { useEffect } from 'react';

type ViewerListener = (isOpen: boolean) => void;

interface SavedStyles {
  bodyOverflow: string;
  bodyPosition: string;
  bodyTop: string;
  bodyLeft: string;
  bodyRight: string;
  bodyWidth: string;
  bodyPaddingRight: string;
  bodyOverscrollBehavior: string;
  htmlOverflow: string;
  htmlOverscrollBehavior: string;
  scrollY: number;
}

let activeLockCount = 0;
let savedStyles: SavedStyles | null = null;
const listeners = new Set<ViewerListener>();

function notifyListeners() {
  const isOpen = activeLockCount > 0;
  listeners.forEach((listener) => listener(isOpen));
}

export function getIsMediaViewerOpen(): boolean {
  if (typeof document === 'undefined') return false;
  return (
    activeLockCount > 0 ||
    document.body.classList.contains('media-fullscreen-open') ||
    Boolean(document.fullscreenElement)
  );
}

export function subscribeMediaViewer(listener: ViewerListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Reference-counted scroll lock shared across all fullscreen media viewers
 * (3D photo carousel, video player, etc.) so concurrent opens/closes never
 * fight over document.body styles or lose the user's scroll position.
 */
export function lockMediaViewport(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  let released = false;

  if (activeLockCount === 0) {
    const body = document.body;
    const html = document.documentElement;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const scrollbarWidth = Math.max(0, window.innerWidth - html.clientWidth);

    savedStyles = {
      bodyOverflow: body.style.overflow,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyLeft: body.style.left,
      bodyRight: body.style.right,
      bodyWidth: body.style.width,
      bodyPaddingRight: body.style.paddingRight,
      bodyOverscrollBehavior: body.style.overscrollBehavior,
      htmlOverflow: html.style.overflow,
      htmlOverscrollBehavior: html.style.overscrollBehavior,
      scrollY,
    };

    body.classList.add('media-fullscreen-open');
    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }
  }

  activeLockCount += 1;
  notifyListeners();

  return () => {
    if (released) return;
    released = true;

    activeLockCount = Math.max(0, activeLockCount - 1);

    if (activeLockCount === 0 && savedStyles) {
      const body = document.body;
      const html = document.documentElement;
      const prev = savedStyles;
      savedStyles = null;

      body.classList.remove('media-fullscreen-open');
      html.style.overflow = prev.htmlOverflow;
      html.style.overscrollBehavior = prev.htmlOverscrollBehavior;
      body.style.overflow = prev.bodyOverflow;
      body.style.position = prev.bodyPosition;
      body.style.top = prev.bodyTop;
      body.style.left = prev.bodyLeft;
      body.style.right = prev.bodyRight;
      body.style.width = prev.bodyWidth;
      body.style.paddingRight = prev.bodyPaddingRight;
      body.style.overscrollBehavior = prev.bodyOverscrollBehavior;

      // Restore the exact scroll position immediately with no jump or animation
      window.scrollTo({ top: prev.scrollY, left: 0, behavior: 'auto' });
    }

    notifyListeners();
  };
}

export function useMediaViewerLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const unlock = lockMediaViewport();
    return unlock;
  }, [active]);
}
