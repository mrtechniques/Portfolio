/**
 * Centralized cross-portfolio destination URLs for MR TECHNIQUES.
 * Configure via environment variables in deployment (.env.local / hosting platform):
 *   - NEXT_PUBLIC_MAIN_HOME_URL
 *   - NEXT_PUBLIC_SOFTWARE_PORTFOLIO_URL
 *   - NEXT_PUBLIC_MEDIA_PORTFOLIO_URL
 */

export const MAIN_HOME_URL =
  process.env.NEXT_PUBLIC_MAIN_HOME_URL || 'http://localhost:3002';

export const SOFTWARE_PORTFOLIO_URL =
  process.env.NEXT_PUBLIC_SOFTWARE_PORTFOLIO_URL || 'http://localhost:3001';

export const MEDIA_PORTFOLIO_URL =
  process.env.NEXT_PUBLIC_MEDIA_PORTFOLIO_URL || 'http://localhost:3000';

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
