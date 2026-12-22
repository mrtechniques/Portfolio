import type { Metadata, Viewport } from "next";
import { Space_Grotesk, IBM_Plex_Sans, Fira_Code } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const firaCode = Fira_Code({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#08080b",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: {
    default: "MR TECHNIQUES — Software Engineer & AI/ML Portfolio",
    template: "%s | MR TECHNIQUES Engineering",
  },
  description:
    "Engineering portfolio of Mohammed Shajith (MR TECHNIQUES) — BE AI & ML Student, Full-Stack Developer, and Computer Vision Builder.",
  keywords: [
    "Mohammed Shajith",
    "MR TECHNIQUES",
    "AI ML Engineer",
    "Software Developer",
    "Full Stack Developer",
    "Next.js",
    "TypeScript",
    "Python",
    "Computer Vision",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${ibmPlexSans.variable} ${firaCode.variable}`}
    >
      <body className="min-h-screen bg-[#08080b] text-[#f4f4f7] selection:bg-cyan-500/30 selection:text-white antialiased overflow-x-clip">
        {children}
      </body>
    </html>
  );
}
