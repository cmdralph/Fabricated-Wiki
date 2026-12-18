// Fails the build when a link inside the site points to a page or an anchor that doesn't exist.
import fs from 'node:fs';
import path from 'node:path';
import { BASE } from '../site.config.mjs';

const DIST = path.resolve('dist');
const pages = new Map(); // url path -> set of ids
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) return walk(p);
  if (!e.name.endsWith('.html')) return;
  const rel = path.relative(DIST, p).replace(/\\/g, '/');
  const url = `${BASE}/${rel.replace(/index\.html$/, '')}`;
  const html = fs.readFileSync(p, 'utf8');
  pages.set(url, { html, ids: new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])) });
});
walk(DIST);

const errors = [];
for (const [url, { html, ids }] of pages) {
  for (const [, raw] of html.matchAll(/\shref="([^"]+)"/g)) {
    const link = raw.replace(/&amp;/g, '&');
    if (/^(https?:|mailto:|data:)/.test(link)) continue;
    const [p, hash] = link.split('#');
    if (!p) { if (hash && hash !== 'top' && !ids.has(hash)) errors.push(`${url} → #${hash}`); continue; }
    if (!p.startsWith(`${BASE}/`)) { errors.push(`${url} → ${link} (outside the site)`); continue; }
    if (/\.(png|xml|css|js|svg|ico|json)$/.test(p)) { if (!fs.existsSync(path.join(DIST, p.slice(BASE.length)))) errors.push(`${url} → ${link}`); continue; }
    const target = pages.get(p.endsWith('/') ? p : `${p}/`);
    if (!target) errors.push(`${url} → ${link} (no such page)`);
    else if (hash && !target.ids.has(decodeURIComponent(hash))) errors.push(`${url} → ${link} (no such anchor)`);
  }
}
if (errors.length) {
  console.error(`${errors.length} broken link(s):\n` + errors.map((e) => `  ${e}`).join('\n'));
  process.exit(1);
}
console.log(`Links checked: ${pages.size} pages, no broken links.`);
