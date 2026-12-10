// Stage the static site into public/ for Cloudflare Workers static-assets
// upload (see README "Cloudflare Worker deployment"). Run via
// `pnpm run build:site`, which rebuilds dist/output.css first.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public');

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'dist'), { recursive: true });
mkdirSync(join(out, 'privacy'), { recursive: true });
mkdirSync(join(out, 'terms'), { recursive: true });
mkdirSync(join(out, 'contact'), { recursive: true });

const files = [
  'index.html',
  'favicon.svg',
  'robots.txt',
  'sitemap.xml',
  join('dist', 'output.css'),
  join('privacy', 'index.html'),
  join('terms', 'index.html'),
  join('contact', 'index.html'),
];

for (const file of files) {
  const src = join(root, file);
  if (!existsSync(src)) {
    console.error(`build-site: missing ${file} (run pnpm run build:css first)`);
    process.exit(1);
  }
  cpSync(src, join(out, file));
}

console.log(`build-site: staged ${files.length} files into public/`);
