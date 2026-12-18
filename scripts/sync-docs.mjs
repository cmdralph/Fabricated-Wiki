// Copies Fabricated's docs and the player-facing parts of its README into the site.
//
// The main repo stays the source of truth: these pages are generated on every build and are not
// committed here. Usage: node scripts/sync-docs.mjs [path to a checkout of cmdralph/Fabricated]
// (default: ./fabricated, where the deploy workflow checks it out).

import fs from 'node:fs';
import path from 'node:path';
import GithubSlugger from 'github-slugger';
import { BASE, REPO } from '../site.config.mjs';

const SRC = path.resolve(process.argv[2] ?? 'fabricated');
const OUT = path.resolve('src/content/docs');
const BLOB = `${REPO}/blob/main/`;
const EDIT = `${REPO}/edit/main/`;

if (!fs.existsSync(path.join(SRC, 'docs/COMPATIBILITY.md'))) {
  console.error(`No Fabricated checkout at ${SRC} (expected docs/COMPATIBILITY.md).`);
  process.exit(1);
}

// Source file (relative to the main repo's root) -> page.
const PAGES = {
  'docs/COMPATIBILITY.md': { slug: 'reference/compatibility', title: 'Compatibility', section: 'reference', order: 1, toc: 2,
    description: 'The support matrix for every loader and Minecraft version, and what works per Fabric API module.' },
  'docs/API.md': { slug: 'reference/api', title: 'Developer API', section: 'reference', order: 2,
    description: "Fabricated's public API for NeoForge and Fabric mods." },
  'docs/CHANGELOG.md': { slug: 'reference/changelog', title: 'Changelog', section: 'reference', order: 3, toc: 2,
    description: 'What changed, newest first, and how it was verified.' },
  'docs/ARCHITECTURE.md': { slug: 'internals/architecture', section: 'internals', title: 'Architecture', order: 1 },
  'docs/MIXINS.md': { slug: 'internals/mixins', section: 'internals', title: 'Mixin inventory', order: 2, toc: 2 },
  'docs/RESEARCH.md': { slug: 'internals/research', section: 'internals', title: 'Research', order: 3 },
  'docs/FINDINGS.md': { slug: 'internals/findings', section: 'internals', title: 'Fixed findings', order: 4, toc: 2 },
  'docs/roadmap.md': { slug: 'internals/roadmap', section: 'internals', title: 'Roadmap', order: 5 },
  'docs/PORTING.md': { slug: 'internals/porting', section: 'internals', title: 'Porting to Forge', order: 6 },
  'CONTRIBUTING.md': { slug: 'internals/contributing', section: 'internals', title: 'Contributing', order: 7 },
};

// Release notes, newest first in the sidebar.
const versionKey = (v) => {
  const [, maj, min, pat, tag = '', n = '0'] = v.match(/v(\d+)\.(\d+)\.(\d+)(?:-([a-z]+)(?:\.(\d+))?)?/) ?? [];
  const tagRank = { alpha: 0, beta: 1, rc: 2, '': 3 }[tag] ?? 0;
  return [+maj, +min, +pat, tagRank, +n];
};
const releases = fs.readdirSync(path.join(SRC, 'docs/releases')).filter((f) => f.endsWith('.md'))
  .map((f) => f.slice(0, -3))
  .sort((a, b) => { const x = versionKey(a), y = versionKey(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i]; return 0; });
releases.forEach((v, i) => {
  PAGES[`docs/releases/${v}.md`] = { slug: `releases/${v.replaceAll('.', '-')}`, title: v, section: 'releases', order: i, description: `Release notes for Fabricated ${v}.` };
});

// The README's player-facing sections, split into guide pages by their level-2 headings.
const README_PAGES = [
  { slug: 'guide/getting-started', title: 'Getting started', section: 'guide', order: 1, sections: ['Platforms', 'Installing'],
    description: 'Which loaders and Minecraft versions Fabricated supports, and how to install it.' },
  { slug: 'guide/what-works', title: 'What works', section: 'guide', order: 2, sections: ['What works today', 'Limitations'],
    description: 'What works today, the Fabric API, other mods, and the limits to know about.' },
  { slug: 'guide/troubleshooting', title: 'Troubleshooting', section: 'guide', order: 3, sections: ['Troubleshooting'], dropTitle: true,
    description: "Fabricated's report, in-game commands, common messages and the configuration file." },
];

const url = (slug, hash = '') => `${BASE}/${slug}/${hash ? '#' + hash : ''}`;
const yaml = (s) => JSON.stringify(s);

// ---------------------------------------------------------------- README
const readme = fs.readFileSync(path.join(SRC, 'README.md'), 'utf8');
const sections = new Map(); // h2 title -> body (without the heading line)
{
  const parts = readme.split(/^## /m);
  for (const part of parts.slice(1)) {
    const nl = part.indexOf('\n');
    sections.set(part.slice(0, nl).trim(), part.slice(nl + 1));
  }
}
// Every heading of the README -> the guide page it lands on (for #anchors in the README and docs).
const readmeAnchors = new Map();
for (const page of README_PAGES) {
  const slugger = new GithubSlugger();
  for (const name of page.sections) {
    if (!sections.has(name)) throw new Error(`README has no "## ${name}" section`);
    const s = new GithubSlugger().slug(name);
    readmeAnchors.set(s, page.dropTitle ? [page.slug, ''] : [page.slug, slugger.slug(name)]);
    for (const [, h] of sections.get(name).matchAll(/^#{3,6} (.+)$/gm)) {
      const id = new GithubSlugger().slug(h.replace(/<[^>]+>/g, '').trim());
      readmeAnchors.set(id, [page.slug, slugger.slug(h.replace(/<[^>]+>/g, '').trim())]);
    }
  }
}

// ---------------------------------------------------------------- links
function rewrite(target, fromFile) {
  if (/^(https?:|mailto:|data:)/.test(target)) return target;
  const [p, hash = ''] = target.split('#');
  if (!p) {
    if (fromFile === 'README.md') {
      const hit = readmeAnchors.get(hash);
      return hit ? url(hit[0], hit[1]) : `${BLOB}README.md#${hash}`;
    }
    return target; // an anchor on the same page
  }
  const resolved = (p.startsWith('/') ? p.slice(1) : path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), p))).replace(/\/$/, '');
  if (PAGES[resolved]) return url(PAGES[resolved].slug, hash);
  if (resolved === 'README.md') {
    const hit = readmeAnchors.get(hash);
    return hit ? url(hit[0], hit[1]) : `${BLOB}README.md${hash ? '#' + hash : ''}`;
  }
  if (resolved === 'docs/releases') return url(PAGES[`docs/releases/${releases[0]}.md`].slug);
  const isDir = fs.existsSync(path.join(SRC, resolved)) && fs.statSync(path.join(SRC, resolved)).isDirectory();
  return `${REPO}/${isDir ? 'tree' : 'blob'}/main/${resolved}${hash ? '#' + hash : ''}`;
}

// Applies f to the text outside fenced code blocks and inline code.
function outsideCode(md, f) {
  return md.split(/(^```[\s\S]*?^```[^\n]*$)/m).map((chunk, i) => (i % 2 ? chunk
    : chunk.split(/(`[^`\n]+`)/).map((c, j) => (j % 2 ? c : f(c))).join(''))).join('');
}

const ALERT = { NOTE: ['note', 'Note'], TIP: ['tip', 'Tip'], IMPORTANT: ['important', 'Important'], WARNING: ['warning', 'Warning'], CAUTION: ['caution', 'Caution'] };

function convert(md, fromFile) {
  md = outsideCode(md, (t) => t
    .replace(/\]\(([^)\s]+)\)/g, (_, u) => `](${rewrite(u, fromFile)})`)
    .replace(/\b(href|src)="([^"]+)"/g, (_, a, u) => `${a}="${rewrite(u, fromFile)}"`));
  // GitHub alerts -> callouts.
  md = md.replace(/^> \[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\n((?:>.*\n?)*)/gm, (_, kind, body) => {
    const [cls, label] = ALERT[kind];
    return `<div class="callout callout-${cls}">\n<p class="callout-title">${label}</p>\n\n${body.replace(/^> ?/gm, '').trimEnd()}\n\n</div>\n`;
  });
  return md;
}

function write(slug, front, body) {
  const file = path.join(OUT, `${slug}.md`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const fm = ['---', `title: ${yaml(front.title)}`];
  if (front.description) fm.push(`description: ${yaml(front.description)}`);
  fm.push(`section: ${front.section}`, `order: ${front.order ?? 0}`, `source: ${yaml(front.source)}`, `editUrl: ${yaml(front.editUrl)}`);
  if (front.toc) fm.push(`toc: ${front.toc}`);
  fm.push('---', '');
  fs.writeFileSync(file, fm.join('\n') + body.trim() + '\n');
}

for (const dir of ['guide', 'reference', 'internals', 'releases']) fs.rmSync(path.join(OUT, dir), { recursive: true, force: true });

// Docs: the first H1 becomes the page title.
for (const [src, page] of Object.entries(PAGES)) {
  let md = fs.readFileSync(path.join(SRC, src), 'utf8');
  md = md.replace(/^# .*\n+/, '');
  write(page.slug, { ...page, source: src, editUrl: EDIT + src }, convert(md, src));
}

// README sections -> guide pages.
for (const page of README_PAGES) {
  let body = '';
  for (const name of page.sections) {
    let s = sections.get(name);
    s = s.replace(/^<img [^>]*eyebrow-[^>]*>\s*$/gm, '').replace(/^<br>\s*$/gm, '');
    if (page.dropTitle) s = s.replace(/^### /gm, '## ').replace(/^#### /gm, '### ');
    body += (page.dropTitle ? '' : `## ${name}\n`) + s + '\n';
  }
  body = body.replace(/\n{3,}/g, '\n\n');
  write(page.slug, { ...page, source: 'README.md', editUrl: `${EDIT}README.md` }, convert(body, 'README.md'));
}

// Facts the home page shows: the newest release notes, and each loader's versions from the support matrix.
{
  const compat = fs.readFileSync(path.join(SRC, 'docs/COMPATIBILITY.md'), 'utf8');
  const header = compat.split('\n').find((l) => /^\| \| NeoForge /.test(l));
  const loaders = {};
  for (const cell of header.split('|').map((c) => c.trim()).filter(Boolean)) {
    const m = cell.match(/^(NeoForge|Forge) ([\d.]+)( \(beta\))?$/);
    if (m) (loaders[m[1]] ??= []).push({ version: m[2], beta: Boolean(m[3]) });
  }
  const meta = { latest: releases[0], latestSlug: PAGES[`docs/releases/${releases[0]}.md`].slug, loaders };
  fs.mkdirSync('src/generated', { recursive: true });
  fs.writeFileSync('src/generated/meta.json', JSON.stringify(meta, null, 2) + '\n');
}

console.log(`Synced ${Object.keys(PAGES).length + README_PAGES.length} pages from ${SRC}`);
