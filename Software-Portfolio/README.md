# MR TECHNIQUES — Software Engineer & AI/ML Portfolio

Standalone engineering portfolio project, completely independent from the Media Portfolio (`D:\CODES\Portfolio` / `D:\CODES\MR-Techniques-Media`).

## Architecture

```text
D:\CODES\MR-Techniques-Software/
├── data/
│   └── skills.json                         # Radar & technical skills matrix data
├── src/
│   ├── app/
│   │   ├── globals.css                     # Engineering dark theme + HUD utility classes
│   │   ├── layout.tsx                      # Syne / Inter / JetBrains Mono font setup
│   │   └── page.tsx                        # Standalone server entry point
│   ├── components/
│   │   ├── SoftwarePortfolioClient.tsx     # 9-section layout (no Software/Media switcher)
│   │   ├── common/Icons.tsx
│   │   ├── engineering/
│   │   │   ├── SoftwareTerminal.tsx        # Preserved interactive engineering terminal
│   │   │   └── EngineeringARHud.tsx        # Engineering-adapted AR system HUD
│   │   └── sections/
│   │       ├── TechnicalArsenal.tsx        # Preserved 6-axis radar & skill cards
│   │       └── SoftwareSection.tsx         # Preserved project dossier & modal viewer
│   ├── lib/
│   │   ├── data.ts
│   │   └── skills.ts
│   └── types/index.ts
└── package.json
```

## Run Locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Future Combined Landing Page

This project has **no Software/Media switcher**. A future top-level MR TECHNIQUES landing page can link directly to both independent deployments:
- **Software Portfolio**: `MR-Techniques-Software`
- **Media Portfolio**: `MR-Techniques-Media` / Media deployment
