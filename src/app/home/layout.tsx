import type { Metadata } from 'next';
import './home.css';

export const metadata: Metadata = {
  title: 'MR TECHNIQUES — Engineering × AI × Creativity',
  description:
    'Interactive galaxy identity network connecting MR TECHNIQUES Software Engineering and Media portfolios.',
};

export default function HomeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-[#050814] text-slate-100 antialiased selection:bg-cyan-500/30 selection:text-white">
      {children}
    </div>
  );
}
