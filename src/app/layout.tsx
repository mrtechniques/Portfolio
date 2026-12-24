import type { Metadata } from 'next';
import { Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import './globals.css';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'MR TECHNIQUES — Engineering × AI × Creativity',
    template: '%s | MR TECHNIQUES',
  },
  description:
    'Unified MR TECHNIQUES portfolio ecosystem: Interactive Galaxy Identity Home, Software Engineering & AI/ML Portfolio, Photography & Videography Media Portfolio, and Centralized Admin.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-[#050814] text-slate-100 antialiased overflow-x-clip">
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
