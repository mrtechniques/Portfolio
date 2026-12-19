import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import CustomCursor from "@/components/common/CustomCursor";
import FilmGrainOverlay from "@/components/common/FilmGrainOverlay";
import { ThemeProvider } from "@/context/ThemeContext";

/**
 * Editorial Display System (Fatimi-inspired high-contrast serif aesthetic)
 * Note: Fatimi is not publicly distributed on Google Fonts; Bodoni Moda is
 * paired here for its sculptural thick-thin contrast and magazine presence.
 */
const bodoniModa = Bodoni_Moda({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const cormorantGaramond = Cormorant_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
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
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://mrtechniques.vercel.app"),
  title: {
    default: "MR TECHNIQUES — Photography & Videography",
    template: "%s | MR TECHNIQUES",
  },
  description:
    "Photography and videography portfolio of MR TECHNIQUES — editorial stills, cinematic films, and visual reels.",
  keywords: [
    "MR TECHNIQUES",
    "Photography Portfolio",
    "Videography Portfolio",
    "Cinematographer",
    "Wedding Films",
    "Automotive Photography",
    "Event Coverage",
    "Editorial Photography",
    "Reels",
  ],
  authors: [{ name: "MR TECHNIQUES", url: "https://instagram.com/mr_techniques" }],
  creator: "MR TECHNIQUES",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://mrtechniques.vercel.app",
    title: "MR TECHNIQUES — Photography & Videography",
    description:
      "Editorial stills, cinematic films, and curated reels by MR TECHNIQUES.",
    siteName: "MR TECHNIQUES",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "MR TECHNIQUES Photography & Videography Portfolio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "MR TECHNIQUES — Photography & Videography",
    description: "Editorial stills, cinematic films, and curated reels.",
    images: ["/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "MR TECHNIQUES",
    url: "https://mrtechniques.vercel.app",
    jobTitle: ["Photographer", "Videographer", "Cinematographer"],
    sameAs: ["https://instagram.com/mr_techniques"],
    knowsAbout: [
      "Photography",
      "Videography",
      "Cinematography",
      "Editorial Stills",
      "Color Grading",
    ],
    description: "Photography and videography portfolio of MR TECHNIQUES.",
  };

  return (
    <html
      lang="en"
      className={`${bodoniModa.variable} ${cormorantGaramond.variable} ${plusJakartaSans.variable}`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-[#08080b] text-[#f4f1ea] selection:bg-white/20 selection:text-white antialiased">
        <ThemeProvider>
          <FilmGrainOverlay />
          <CustomCursor />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
