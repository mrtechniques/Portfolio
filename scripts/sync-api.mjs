import fs from 'fs';
import path from 'path';

function copyApi(src, dest, alias) {
  fs.mkdirSync(dest, { recursive: true });
  let count = 0;
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      count += copyApi(s, d, alias);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      let c = fs.readFileSync(s, 'utf8');
      c = c.replace(/(['"])@\//g, `$1${alias}/`);
      fs.writeFileSync(d, c, 'utf8');
      count++;
    }
  }
  return count;
}

const n = copyApi(
  path.join(process.cwd(), 'Home', 'src', 'app', 'api'),
  path.join(process.cwd(), 'src', 'app', 'api'),
  '@home'
);
console.log(`Copied ${n} unified API route files.`);
