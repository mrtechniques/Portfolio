# Preserved Software Portfolio Components

This folder contains the **complete, unmodified working source code** for the MR TECHNIQUES Software / Media switcher, Software Terminal, Media AR HUD / Viewfinder, Technical Arsenal, and supporting Software Portfolio files, preserved for safe reuse or restoration.

> **Important:** Do not import or render files from `preserved-software-portfolio/` inside the standalone Media Portfolio (`D:\CODES\MR-Techniques-Media`).

## Directory Contents

| Path | Description |
| --- | --- |
| `components/portfolio-switcher/PortfolioSwitcher.tsx` | Orchestrates the Software / Media mode switch with `localStorage` persistence (`mr_techniques_hero_mode`) and Framer Motion `AnimatePresence` transitions. |
| `components/portfolio-switcher/components/SwitchControls.tsx` | Exact copy of `HeroModeSwitcher.tsx` glassmorphism toggle bar. |
| `components/portfolio-switcher/components/SoftwareTerminal.tsx` | Complete interactive cyber/code terminal interface with animations, snippets, and controls. |
| `components/portfolio-switcher/components/MediaARViewfinder.tsx` | Complete AR camera viewfinder HUD with scanning overlays, telemetry, and media controls. |
| `components/portfolio-switcher/types/index.ts` | TypeScript interfaces (`PortfolioMode`, `PortfolioSwitcherProps`, etc.). |
| `components/portfolio-switcher/index.ts` | Clean barrel export. |
| `components/hero/` | Original untouched copies of `HeroModeSwitcher.tsx`, `SoftwareTerminal.tsx`, and `MediaARViewfinder.tsx`. |
| `components/sections/HeroSection.tsx` | Original hero section integrating `PortfolioSwitcher` and the two-panel Creative/Software promo cards. |
| `components/sections/TechnicalArsenal.tsx` | 6-axis radar chart and interactive skills matrix. |
| `components/sections/SoftwareSection.tsx` | Software projects dossier grid and modal viewer. |
| `components/PortfolioHome.tsx` | Original combined homepage layout. |
| `components/common/` | Original `Navigation.tsx`, `Footer.tsx`, and `Icons.tsx`. |
| `lib/skills.ts` | Reads `data/skills.json` for `TechnicalArsenal`. |
| `lib/data.ts` | Fallback sample data for photos, videos, projects, services, and gear. |
| `lib/drive.ts` | Google Drive v3 API + GitHub enrichment helpers. |
| `types/index.ts` | Core TypeScript types (`SkillsData`, `ProjectItem`, `PhotoItem`, `VideoItem`, etc.). |
| `data/skills.json` | JSON dataset powering the radar chart and skill cards. |
| `styles/globals.css` | Original Tailwind v4 stylesheet containing `.glass-panel-blue`, `.glass-panel-gold`, `.tech-grid-bg`, `.glow-blue`, `.glow-red`, `.glow-gold`. |
| `package.json` | Snapshot of dependency versions used by these components. |

## Required Dependencies

To reuse these components in a Next.js + React + TypeScript + Tailwind CSS v4 project:

```bash
npm install framer-motion lucide-react
```

## Required CSS Utilities

Copy the custom utility classes from `styles/globals.css` (`.glass-panel`, `.glass-panel-blue`, `.glass-panel-gold`, `.tech-grid-bg`, `.tech-crosshair-bg`, `.glow-blue`, `.glow-red`, `.glow-gold`, `.no-scrollbar`) into your target project's `globals.css`.

## How to Reuse

1. Copy the desired folder(s) into your target project's `src/components/` directory.
2. Copy `lib/skills.ts`, `types/index.ts`, and `data/skills.json` if using `TechnicalArsenal`.
3. Import from the clean barrel export:

```tsx
import { PortfolioSwitcher } from '@/components/portfolio-switcher';

export default function Example() {
  return <PortfolioSwitcher defaultMode="software" />;
}
```
