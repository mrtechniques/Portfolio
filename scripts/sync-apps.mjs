import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();

function copyDir(src, dest, rewriteAlias) {
  if (!fs.existsSync(src)) return 0;
  fs.mkdirSync(dest, { recursive: true });
  let count = 0;
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      count += copyDir(s, d, rewriteAlias);
    } else {
      if (rewriteAlias && /\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) {
        let content = fs.readFileSync(s, 'utf8');
        content = content.replace(/(['"])@\//g, `$1${rewriteAlias}/`);
        fs.writeFileSync(d, content, 'utf8');
      } else {
        fs.copyFileSync(s, d);
      }
      count++;
    }
  }
  return count;
}

const apps = [
  { name: 'home', src: path.join(ROOT, 'Home', 'src'), alias: '@home', dirs: ['components', 'lib', 'types'] },
  { name: 'software', src: path.join(ROOT, 'Software-Portfolio', 'src'), alias: '@software', dirs: ['components', 'context', 'lib', 'types'] },
  { name: 'media', src: path.join(ROOT, 'Media-Portfolio', 'src'), alias: '@media', dirs: ['components', 'context', 'lib', 'types'] },
];

for (const app of apps) {
  let total = 0;
  for (const sub of app.dirs) {
    total += copyDir(path.join(app.src, sub), path.join(ROOT, 'src', 'apps', app.name, sub), app.alias);
  }
  console.log(`Synced ${app.name}: ${total} source files`);
}

// Copy public assets non-destructively (brand + intro frames)
const pubCount = copyDir(path.join(ROOT, 'Media-Portfolio', 'public'), path.join(ROOT, 'public'), null);
console.log(`Synced public assets: ${pubCount} files`);

// Copy data files non-destructively
const dataDir = path.join(ROOT, 'data');
fs.mkdirSync(dataDir, { recursive: true });
const dataCopies = [
  ['Home/data/network.json', 'data/network.json'],
  ['Software-Portfolio/data/cms.json', 'data/cms.json'],
  ['Media-Portfolio/data/cms-db.json', 'data/cms-db.json'],
];
for (const [fromRel, toRel] of dataCopies) {
  const from = path.join(ROOT, fromRel);
  const to = path.join(ROOT, toRel);
  if (fs.existsSync(from) && !fs.existsSync(to)) {
    fs.copyFileSync(from, to);
    console.log(`Copied data: ${toRel}`);
  }
}

// Unified internal route links (no localhost ports!)
const unifiedLinksContent = `/**
 * Unified internal cross-portfolio navigation routes for MR TECHNIQUES.
 * All three experiences + central admin operate under one Next.js origin (http://localhost:3000).
 */
export const MAIN_HOME_URL = '/home';
export const SOFTWARE_PORTFOLIO_URL = '/software';
export const MEDIA_PORTFOLIO_URL = '/media';
export const CENTRAL_ADMIN_URL = '/admin';

export type PortfolioKey = 'home' | 'software' | 'media';

export interface PortfolioLinkItem {
  key: PortfolioKey;
  label: string;
  href: string;
}

export const PORTFOLIO_LINKS: PortfolioLinkItem[] = [
  { key: 'home', label: 'Home', href: MAIN_HOME_URL },
  { key: 'software', label: 'Software', href: SOFTWARE_PORTFOLIO_URL },
  { key: 'media', label: 'Media', href: MEDIA_PORTFOLIO_URL },
];
`;

for (const app of apps) {
  const p = path.join(ROOT, 'src', 'apps', app.name, 'lib', 'portfolioLinks.ts');
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, unifiedLinksContent, 'utf8');
}
console.log('Updated unified portfolioLinks.ts for home, software, media');

// Point Home's central store at root `shared-cms/` and root `data/`
const storePath = path.join(ROOT, 'src', 'apps', 'home', 'lib', 'central', 'store.ts');
if (fs.existsSync(storePath)) {
  let storeSrc = fs.readFileSync(storePath, 'utf8');
  storeSrc = storeSrc
    .replace("const PORTFOLIO_ROOT = path.resolve(process.cwd(), '..');", "const PORTFOLIO_ROOT = process.cwd();")
    .replace("path.join(PORTFOLIO_ROOT, 'Home', 'data', 'network.json')", "path.join(PORTFOLIO_ROOT, 'data', 'network.json')")
    .replace("path.join(PORTFOLIO_ROOT, 'Software-Portfolio', 'data', 'cms.json')", "path.join(PORTFOLIO_ROOT, 'data', 'cms.json')")
    .replace("path.join(PORTFOLIO_ROOT, 'Media-Portfolio', 'data', 'cms-db.json')", "path.join(PORTFOLIO_ROOT, 'data', 'cms-db.json')");
  fs.writeFileSync(storePath, storeSrc, 'utf8');
  console.log('Patched central store paths for unified root app');
}

// Make HomeExperience prefer unified internal routes over old localhost:300x values in network.json
const homeExpPath = path.join(ROOT, 'src', 'apps', 'home', 'components', 'HomeExperience.tsx');
if (fs.existsSync(homeExpPath)) {
  let src = fs.readFileSync(homeExpPath, 'utf8');
  src = src
    .replace("const mediaHref = mediaDest?.url || MEDIA_PORTFOLIO_URL;", "const mediaHref = mediaDest?.url && !mediaDest.url.includes('localhost:300') ? mediaDest.url : MEDIA_PORTFOLIO_URL;")
    .replace("const softwareHref = softwareDest?.url || SOFTWARE_PORTFOLIO_URL;", "const softwareHref = softwareDest?.url && !softwareDest.url.includes('localhost:300') ? softwareDest.url : SOFTWARE_PORTFOLIO_URL;");
  fs.writeFileSync(homeExpPath, src, 'utf8');
  console.log('Patched HomeExperience destination URLs to unified /media & /software routes');
}
