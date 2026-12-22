import fs from 'fs';
import path from 'path';

const root = process.cwd();
const requiredPaths = [
  'src/app/page.tsx',
  'src/app/home/page.tsx',
  'src/app/software/page.tsx',
  'src/app/software/projects/page.tsx',
  'src/app/software/experience/page.tsx',
  'src/app/media/page.tsx',
  'src/app/media/home/page.tsx',
  'src/app/media/photography/page.tsx',
  'src/app/media/videography/page.tsx',
  'src/app/media/reels/page.tsx',
  'src/app/admin/page.tsx',
  'src/app/api/public/[site]/route.ts',
  'src/app/api/central/overview/route.ts',
  'src/apps/home/components/network/galaxyEngine.ts',
  'src/apps/home/components/admin/CentralAdminShell.tsx',
  'data/network.json',
  'data/cms.json',
  'public/intro/light',
  'public/intro/dark',
];

let failed = 0;
for (const rel of requiredPaths) {
  const exists = fs.existsSync(path.join(root, rel));
  console.log(`${exists ? 'PASS' : 'FAIL'} ${rel}`);
  if (!exists) failed++;
}

if (failed > 0) {
  console.error(`\nSmoke test failed: ${failed} missing item(s).`);
  process.exit(1);
}
console.log('\nAll unified ecosystem smoke checks passed.');
