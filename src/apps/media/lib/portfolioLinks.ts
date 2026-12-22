/**
 * Unified internal cross-portfolio navigation routes for MR TECHNIQUES.
 * All three experiences + central admin operate under one Next.js origin (http://localhost:3000).
 */
export const MAIN_HOME_URL = '/home';
export const SOFTWARE_PORTFOLIO_URL = '/software';
export const MEDIA_PORTFOLIO_URL = '/media';
export const CENTRAL_ADMIN_URL = '/admin';

export type PortfolioKey = 'home' | 'software' | 'media';

export interface PortfolioLinkItem {
  key: PortfolioKey;
  label: string;
  href: string;
}

export const PORTFOLIO_LINKS: PortfolioLinkItem[] = [
  { key: 'home', label: 'Home', href: MAIN_HOME_URL },
  { key: 'software', label: 'Software', href: SOFTWARE_PORTFOLIO_URL },
  { key: 'media', label: 'Media', href: MEDIA_PORTFOLIO_URL },
];
