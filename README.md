# MR TECHNIQUES — Unified Portfolio Ecosystem

The complete **MR TECHNIQUES** digital ecosystem runs as **one unified Next.js 16.3.6 App Router application** on a single origin (`http://localhost:3000`), combining three independent visual experiences and one centralized administration dashboard.

## Routes (`http://localhost:3000`)

| Route | Purpose |
| :--- | :--- |
| `/` | Redirects to `/home` |
| `/home` | Main MR TECHNIQUES interactive **Galaxy Graph** homepage |
| `/software` | Software Engineering & AI/ML Portfolio (`SoftwareTerminal`, `TechnicalArsenal` + 6-axis `RadarChart`, `Projects` + `Expo Mode`) |
| `/software/projects` | Full Software Projects listing |
| `/software/experience` | Dedicated Experience page |
| `/media` | Media Portfolio landing page (`ScrollIntro`, `SonyCameraHero`, Photography, Videography, Reels, Contact) |
| `/media/home` | Media Homepage |
| `/media/photography` | Photography Masonry Gallery & 3D Curved Lens Carousel |
| `/media/videography` | Videography Portfolio (`ArcGallery`) |
| `/media/reels` | Reels & Instagram Showcase |
| `/admin` | **Centralized Admin Control Center** (Dashboard, Home, Software, Media, Common Data, Asset Library, Publishing, Activity Logs, Settings) |
| `/admin/{home,software,media,common,assets,settings}` | Shortcuts redirecting to `/admin` |

### API Endpoints

- `GET /api/graph` — Public graph payload for `/home`
- `GET /api/public/{home|software|media}` — Read-only published content + resolved `Common Data` (with per-site overrides)
- `/api/central/*` — Protected admin APIs (`overview`, `scope/[scope]`, `publish/[scope]`, `versions/[scope]`, `assets`, `uploads/[filename]`, `audit`)
- `/api/admin/*` — Authentication & graph editor endpoints

## Quick Start (One Command)

```powershell
cd D:\CODES\Portfolio
pnpm install
pnpm dev
```

Open **`http://localhost:3000`**.

> Stop any older servers still listening on ports `3000`, `3001`, or `3002` before starting `pnpm dev`.

### Available Commands

```powershell
pnpm dev        # Start unified ecosystem on http://localhost:3000
pnpm build      # Production build (next build --webpack)
pnpm start      # Start production server on http://localhost:3000
pnpm lint       # Run ESLint across the unified app
pnpm typecheck  # Run TypeScript type check (tsc --noEmit)
pnpm test       # Run ecosystem smoke checks (scripts/smoke-test.mjs)
```

## Centralized Admin Login

Open **`http://localhost:3000/admin`**.

- **Dev default:** `admin` / `mrtechniques2026`
- Override credentials in `.env.local` using:
  - `HOME_ADMIN_USERNAME`
  - `HOME_ADMIN_PASSWORD`
  - `HOME_SESSION_SECRET`
  - `SHARED_CMS_DIR` (optional; defaults to `./shared-cms`)
  - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_ALLOWED_EMAILS` (optional Google OAuth allow-list)

## Directory Structure

```text
D:\CODES\Portfolio\
├── src/
│   ├── app/                      # Unified App Router pages, independent layouts, scoped CSS, APIs
│   └── apps/
│       ├── home/                 # Galaxy Graph engine, NetworkCanvas, Central Admin UI & store (@home/*)
│       ├── software/             # Software Terminal, Arsenal, RadarChart, Projects, Expo Mode (@software/*)
│       └── media/                # ScrollIntro, SonyCameraHero, Masonry, 3D Carousel, ArcGallery (@media/*)
├── public/                       # Static assets & intro WebP frame sequences (light/dark)
├── data/                         # Unified JSON seed data (network.json, cms.json, cms-db.json)
├── shared-cms/                   # Auto-created centralized store (draft/, published/, versions/, uploads/, audit-logs.json)
├── scripts/
│   ├── sync-apps.mjs             # Non-destructive source/asset sync helper
│   ├── sync-api.mjs              # API route sync helper
│   └── smoke-test.mjs            # Route & asset verification checks
├── Home/                         # Original archived Home app
├── Software-Portfolio/           # Original archived Software app
├── Media-Portfolio/              # Original archived Media app
├── preserved-software-portfolio/ # Archived original software reference components
├── package.json                  # Unified root scripts & dependencies
├── tsconfig.json                 # Isolated path aliases (@/*, @home/*, @software/*, @media/*)
└── README.md
```

## Notes

- **Original folders are preserved untouched** as safe archives; the unified app runs entirely from the root `D:\CODES\Portfolio\`.
- **Independent visual identities:** `/home`, `/software`, and `/media` each use their own layout, fonts, theme provider, and scoped CSS (`home.css`, `software.css`, `media.css`).
- **Root Git history** (including backup branch `backup/pre-split-20261219`) is preserved in `D:\CODES\Portfolio\.git`.
