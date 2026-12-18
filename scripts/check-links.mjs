// Checks every internal link, image and asset referenced from the built site (dist/).
// Run after `npm run build`:  npm run check:links
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const ROOT = resolve('dist');

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (p.endsWith('.html')) out.push(p);
  }
  return out;
}

async function exists(urlPath) {
  const clean = decodeURIComponent(urlPath.split('#')[0].split('?')[0]);
  const p = join(ROOT, clean);
  try {
    const s = await stat(p);
    if (s.isFile()) return true;
    if (s.isDirectory()) return (await stat(join(p, 'index.html'))).isFile();
  } catch {}
  return false;
}

const pages = await walk(ROOT);
let bad = 0;
let checked = 0;
for (const page of pages) {
  const html = await readFile(page, 'utf8');
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const refs = [...html.matchAll(/\s(?:href|src|srcset)="([^"]+)"/g)].flatMap((m) =>
    m[1].split(',').map((s) => s.trim().split(/\s+/)[0]),
  );
  for (const ref of refs) {
    if (!ref || /^(https?:|mailto:|tel:|data:)/.test(ref)) continue;
    checked++;
    if (ref.startsWith('#')) {
      if (ref.length > 1 && !ids.has(ref.slice(1))) {
        bad++;
        console.log(`MISSING ANCHOR ${ref}  in ${page.replace(ROOT, '')}`);
      }
      continue;
    }
    if (!(await exists(ref))) {
      bad++;
      console.log(`BROKEN ${ref}  in ${page.replace(ROOT, '')}`);
    }
  }
}
console.log(`${pages.length} pages, ${checked} internal refs checked, ${bad} problems`);
process.exit(bad ? 1 : 0);
