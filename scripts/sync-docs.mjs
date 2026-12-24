// Copies Fabricated's docs, the player-facing parts of its READMEs and Fabricated-FML's README into the site.
//
// The project repos stay the source of truth: these pages are generated on every build and are not
// committed here. Usage:
//   node scripts/sync-docs.mjs [fabricated] [fabricated-fml] [fabricated-forge] [fabricated-forge-legacy]
// Each argument is a checkout: Fabricated's main, Fabricated-FML's main, and Fabricated's forge and
// forge-legacy branches. The defaults are the folders the deploy workflow checks them out to.

import fs from 'node:fs';
import path from 'node:path';
import GithubSlugger from 'github-slugger';
import { BASE, REPO, FML_REPO } from '../site.config.mjs';

const [SRC, FML_SRC, FORGE_SRC, LEGACY_SRC] = ['fabricated', 'fabricated-fml', 'fabricated-forge', 'fabricated-forge-legacy']
  .map((dir, i) => path.resolve(process.argv[i + 2] ?? dir));
const OUT = path.resolve('src/content/docs');
const BLOB = `${REPO}/blob/main/`;
const EDIT = `${REPO}/edit/main/`;

if (!fs.existsSync(path.join(SRC, 'docs/COMPATIBILITY.md'))) {
  console.error(`No Fabricated checkout at ${SRC} (expected docs/COMPATIBILITY.md).`);
  process.exit(1);
}
for (const [dir, what] of [[FML_SRC, 'Fabricated-FML'], [FORGE_SRC, "Fabricated's forge branch"], [LEGACY_SRC, "Fabricated's forge-legacy branch"]]) {
  if (fs.existsSync(path.join(dir, 'README.md'))) continue;
  console.error(`No checkout of ${what} at ${dir} (expected README.md).`);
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

const FML_SLUG = 'fabricated-fml/overview';

const url = (slug, hash = '') => `${BASE}/${slug}/${hash ? '#' + hash : ''}`;
const yaml = (s) => JSON.stringify(s);

// ---------------------------------------------------------------- README
const readme = fs.readFileSync(path.join(SRC, 'README.md'), 'utf8');
// h2 title -> body (without the heading line)
const splitSections = (md) => new Map(md.split(/^## /m).slice(1).map((part) => {
  const nl = part.indexOf('\n');
  return [part.slice(0, nl).trim(), part.slice(nl + 1)];
}));
const sections = splitSections(readme);
// The release warning above the README's first section, while there is one.
const releaseWarning = readme.split(/^## /m)[0].match(/^> \[!WARNING\]\n(?:>.*\n?)+/m)?.[0] ?? '';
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
  if (resolved === FML_SLUG) return url(FML_SLUG, hash);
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

// ---------------------------------------------------------------- support matrix
// Each loader's versions, with the oldest loader build its jar accepts.
const loaders = {};
{
  const cells = (line) => line.split('|').slice(1, -1).map((c) => c.trim());
  const lines = fs.readFileSync(path.join(SRC, 'docs/COMPATIBILITY.md'), 'utf8').split('\n');
  const header = cells(lines.find((l) => /^\| \| NeoForge /.test(l)));
  const required = cells(lines.find((l) => l.startsWith('| Loader versions the jar requires')) ?? '');
  header.forEach((cell, i) => {
    const m = cell.match(/^(NeoForge|Forge) ([\d.]+)( \(beta\))?$/);
    if (!m) return;
    const min = required[i]?.match(/^`\[([^,]+),/)?.[1];
    if (!min) throw new Error(`COMPATIBILITY.md doesn't say which ${m[1]} build Minecraft ${m[2]} needs`);
    (loaders[m[1]] ??= []).push({ version: m[2], beta: Boolean(m[3]), min });
  });
}

// ---------------------------------------------------------------- Getting started
function installSection(dir, branch) {
  const body = splitSections(fs.readFileSync(path.join(dir, 'README.md'), 'utf8')).get('Installing');
  if (!body) throw new Error(`The ${branch} branch's README has no "## Installing" section`);
  return body.trim();
}
const twinNote = `> [!NOTE]
> Fabricated runs **Fabric mods on NeoForge and Forge**. For the other way round, Forge and NeoForge mods on Fabric,
> see its twin project, [Fabricated-FML](${FML_SLUG}).

`;
const gettingStartedOutro = `
## Installing on Forge

### Minecraft 1.21.1 and later

${installSection(FORGE_SRC, 'forge')}

### Minecraft 1.19.2 and 1.20.1

${installSection(LEGACY_SRC, 'forge-legacy')}

## Loader versions

The oldest loader build each jar accepts.

| Loader | Minecraft | Needs |
|:--|:--|:--|
${Object.entries(loaders).flatMap(([name, versions]) => versions.map((v) => `| ${name} | ${v.version} | ${v.min} or later |`)).join('\n')}
`;

function write(slug, front, body) {
  const file = path.join(OUT, `${slug}.md`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const fm = ['---', `title: ${yaml(front.title)}`];
  if (front.description) fm.push(`description: ${yaml(front.description)}`);
  fm.push(`section: ${front.section}`, `order: ${front.order ?? 0}`, `source: ${yaml(front.source)}`, `sourceUrl: ${yaml(front.sourceUrl)}`, `editUrl: ${yaml(front.editUrl)}`);
  if (front.toc) fm.push(`toc: ${front.toc}`);
  fm.push('---', '');
  fs.writeFileSync(file, fm.join('\n') + body.trim() + '\n');
}

for (const dir of ['guide', 'reference', 'internals', 'releases', 'fabricated-fml']) fs.rmSync(path.join(OUT, dir), { recursive: true, force: true });

// Docs: the first H1 becomes the page title.
for (const [src, page] of Object.entries(PAGES)) {
  let md = fs.readFileSync(path.join(SRC, src), 'utf8');
  md = md.replace(/^# .*\n+/, '');
  write(page.slug, { ...page, source: src, sourceUrl: BLOB + src, editUrl: EDIT + src }, convert(md, src));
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
  if (page.slug === 'guide/getting-started') body = `${releaseWarning}\n${twinNote}` + body + gettingStartedOutro;
  body = body.replace(/\n{3,}/g, '\n\n');
  write(page.slug, { ...page, source: 'README.md', sourceUrl: `${BLOB}README.md`, editUrl: `${EDIT}README.md` }, convert(body, 'README.md'));
}

// Fabricated-FML: its README is the page, so the site says what the project says.
const fmlReadme = fs.readFileSync(path.join(FML_SRC, 'README.md'), 'utf8').replace(/^# .*\n+/, '');
{
  const body = outsideCode(fmlReadme, (t) => t.replace(/\]\((?!https?:|mailto:|#)([^)\s]+)\)/g, (_, u) => `](${FML_REPO}/blob/main/${u.replace(/^\.?\//, '')})`))
    .replace(/^### /gm, '## ');
  write(FML_SLUG, { title: 'Fabricated-FML', section: 'fabricated-fml', order: 1,
    description: "Fabricated's twin project: Forge and NeoForge mods on Fabric.",
    source: 'README.md', sourceUrl: `${FML_REPO}/blob/main/README.md`, editUrl: `${FML_REPO}/edit/main/README.md` }, body);
}

// Facts the home page shows: the newest release notes, each loader's versions, and Fabricated-FML's status.
{
  const status = fmlReadme.match(/^#{2,3} .*Status\s*\n+([^\n]+)/m)?.[1].replace(/\*\*/g, '') ?? '';
  const meta = { latest: releases[0], latestSlug: PAGES[`docs/releases/${releases[0]}.md`].slug, loaders, fml: { slug: FML_SLUG, status } };
  fs.mkdirSync('src/generated', { recursive: true });
  fs.writeFileSync('src/generated/meta.json', JSON.stringify(meta, null, 2) + '\n');
}

console.log(`Synced ${Object.keys(PAGES).length + README_PAGES.length + 1} pages from ${SRC} and ${FML_SRC}`);
