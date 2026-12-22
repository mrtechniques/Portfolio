import type { Metadata } from 'next';
import { Cinzel, Cormorant_Garamond, Fira_Code } from 'next/font/google';
import { ThemeProvider } from '@software/context/ThemeContext';
import './software.css';

const cinzel = Cinzel({
  variable: '--font-display',
  subsets: ['latin'],
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  variable: '--font-sans',
  subsets: ['latin'],
  display: 'swap',
});

const firaCode = Fira_Code({
  variable: '--font-mono',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Software Engineer & AI/ML Portfolio',
  description:
    'Engineering portfolio of Mohammed Shajith (MR TECHNIQUES) — BE AI & ML Student, Full-Stack Developer, and Computer Vision Builder.',
};

export default function SoftwareLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div
      className={`${cinzel.variable} ${cormorant.variable} ${firaCode.variable} min-h-screen bg-[#08080b] text-[#f4f4f7] selection:bg-cyan-500/30 selection:text-white antialiased overflow-x-clip`}
    >
      <ThemeProvider>{children}</ThemeProvider>
    </div>
  );
}
