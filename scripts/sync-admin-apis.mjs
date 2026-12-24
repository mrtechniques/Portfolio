import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();

function copyAndPatchApi(srcDir, destDir, alias, authReplacements) {
  let count = 0;
  if (!fs.existsSync(srcDir)) return 0;
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, entry.name);
    const d = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      // Skip duplicate login/logout/session/me/oauth routes — unified auth handles these!
      if (['login', 'logout', 'session', 'me', 'oauth'].includes(entry.name)) continue;
      count += copyAndPatchApi(s, d, alias, authReplacements);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      let c = fs.readFileSync(s, 'utf8');
      c = c.replace(/(['"])@\//g, `$1${alias}/`);
      for (const [pattern, replacement] of authReplacements) {
        c = c.replace(pattern, replacement);
      }
      fs.writeFileSync(d, c, 'utf8');
      count++;
    }
  }
  return count;
}

// 1. Software Admin APIs -> src/app/api/software-admin/
const swCount = copyAndPatchApi(
  path.join(ROOT, 'Software-Portfolio', 'src', 'app', 'api', 'admin'),
  path.join(ROOT, 'src', 'app', 'api', 'software-admin'),
  '@software',
  [
    [
      /import\s*\{\s*isAuthenticated\s*\}\s*from\s*['"]@software\/lib\/cms\/auth['"];?/g,
      "import { getCentralSession as isAuthenticated } from '@home/lib/central/auth';",
    ],
    [
      /import\s*\{([^}]*)\bisAuthenticated\b([^}]*)\}\s*from\s*['"]@software\/lib\/cms\/auth['"];?/g,
      "import { getCentralSession as isAuthenticated } from '@home/lib/central/auth';",
    ],
  ]
);
console.log(`Mounted ${swCount} Software Admin API routes at /api/software-admin/*`);

// 2. Media Admin APIs -> src/app/api/media-admin/
const mediaCount = copyAndPatchApi(
  path.join(ROOT, 'Media-Portfolio', 'src', 'app', 'api', 'admin'),
  path.join(ROOT, 'src', 'app', 'api', 'media-admin'),
  '@media',
  [
    [
      /import\s*\{\s*getAdminSession\s*\}\s*from\s*['"]@media\/lib\/admin\/auth['"];?/g,
      "import { getCentralSession } from '@home/lib/central/auth';\nasync function getAdminSession() { const s = await getCentralSession(); return s ? { userId: 'central-owner', email: s.username + '@mrtechniques.local', name: s.username, role: s.role, exp: s.exp } : null; }",
    ],
    [
      /import\s*\{([^}]*)\bgetAdminSession\b([^}]*)\}\s*from\s*['"]@media\/lib\/admin\/auth['"];?/g,
      "import { getCentralSession } from '@home/lib/central/auth';\nasync function getAdminSession() { const s = await getCentralSession(); return s ? { userId: 'central-owner', email: s.username + '@mrtechniques.local', name: s.username, role: s.role, exp: s.exp } : null; }",
    ],
  ]
);
console.log(`Mounted ${mediaCount} Media Admin API routes at /api/media-admin/*`);

// 3. Rewrite fetch URLs in copied SoftwareAdminDashboard.tsx -> /api/software-admin/
const swComp = path.join(ROOT, 'src', 'apps', 'software', 'components', 'admin', 'SoftwareAdminDashboard.tsx');
if (fs.existsSync(swComp)) {
  let src = fs.readFileSync(swComp, 'utf8');
  src = src.replace(/\/api\/admin\/(cms|export|import|reset|upload)/g, '/api/software-admin/$1');
  fs.writeFileSync(swComp, src, 'utf8');
  console.log('Rewrote SoftwareAdminDashboard API paths -> /api/software-admin/*');
}

// 4. Rewrite fetch URLs in copied Media admin components -> /api/media-admin/
const mediaAdminDir = path.join(ROOT, 'src', 'apps', 'media', 'components', 'admin');
if (fs.existsSync(mediaAdminDir)) {
  for (const file of fs.readdirSync(mediaAdminDir)) {
    if (!/\.(ts|tsx)$/.test(file)) continue;
    const p = path.join(mediaAdminDir, file);
    let src = fs.readFileSync(p, 'utf8');
    const updated = src.replace(
      /\/api\/admin\/(content|dashboard|drive|events|logs|photos|reels|upload|videos)/g,
      '/api/media-admin/$1'
    );
    if (updated !== src) {
      fs.writeFileSync(p, updated, 'utf8');
      console.log(`Rewrote ${file} API paths -> /api/media-admin/*`);
    }
  }
}
