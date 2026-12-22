import type { Metadata } from 'next';
import { Bodoni_Moda, Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
import CustomCursor from '@media/components/common/CustomCursor';
import FilmGrainOverlay from '@media/components/common/FilmGrainOverlay';
import { ThemeProvider } from '@media/context/ThemeContext';
import './media.css';

const bodoniModa = Bodoni_Moda({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
});

const cormorantGaramond = Cormorant_Garamond({
  variable: '--font-serif',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  style: ['normal', 'italic'],
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: '--font-sans',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Photography & Videography',
  description:
    'Photography and videography portfolio of MR TECHNIQUES — editorial stills, cinematic films, and visual reels.',
};

export default function MediaLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div
      className={`${bodoniModa.variable} ${cormorantGaramond.variable} ${plusJakartaSans.variable} min-h-screen bg-[#08080b] text-[#f4f1ea] selection:bg-white/20 selection:text-white antialiased`}
    >
      <ThemeProvider>
        <FilmGrainOverlay />
        <CustomCursor />
        {children}
      </ThemeProvider>
    </div>
  );
}
