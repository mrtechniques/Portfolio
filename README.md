# MR TECHNIQUES — Portfolio Monorepo

All MR TECHNIQUES portfolio applications are organized inside this directory as completely independent projects.

## Directory Structure

```text
D:\CODES\Portfolio\
├── Media-Portfolio\       # Standalone Photography, Videography & Reels portfolio + /admin CMS
├── Software-Portfolio\    # Standalone Software Engineer & AI/ML portfolio (Terminal, AR HUD, Interactive Radar Arsenal)
├── Home\                  # Reserved (empty) for the future central landing page
├── preserved-software-portfolio\  # Archived original software reference files
└── README.md              # This overview
```

Each portfolio application maintains its own:
- `package.json` and `node_modules/`
- `next.config.ts`, `tsconfig.json`, and ESLint configuration
- Environment variables (`.env` / `.env.example`)
- Independent build and deployment configuration

## Running Each Application Independently

### Media Portfolio (`Media-Portfolio/`)

```powershell
cd D:\CODES\Portfolio\Media-Portfolio
npm install
npm run dev
```

For a production build in this environment:

```powershell
npx next build --webpack
```

### Software Portfolio (`Software-Portfolio/`)

```powershell
cd D:\CODES\Portfolio\Software-Portfolio
npm install
npm run dev
```

For a production build in this environment:

```powershell
npx next build --webpack
```

### Home (`Home/`)

Empty placeholder directory reserved for the future central landing page. Not yet implemented.

## Notes

- The two portfolio applications are intentionally kept separate — do not merge them into a single Next.js app or introduce a cross-portfolio switcher.
- Root Git history (including backup branch `backup/pre-split-20261219`) is preserved in `D:\CODES\Portfolio\.git`.
