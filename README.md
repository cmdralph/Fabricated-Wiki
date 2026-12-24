<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cmdralph/Fabricated/main/.github/assets/banner-dark.png"><img src="https://raw.githubusercontent.com/cmdralph/Fabricated/main/.github/assets/banner-light.png" alt="Fabricated" width="100%"></picture>
</p>

<h3 align="center">Docs and wiki for Fabricated and Fabricated-FML</h3>

<p align="center">
  <a href="https://cmdralph.github.io/Fabricated-Wiki/"><b>Open the site</b></a>&nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="https://github.com/cmdralph/Fabricated"><b>Fabricated</b></a>&nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="https://github.com/cmdralph/Fabricated-FML"><b>Fabricated-FML</b></a>&nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="https://github.com/cmdralph/Fabricated/issues/new?template=bug_report.yml"><b>Report a bug</b></a>
</p>

This repo builds the [docs site](https://cmdralph.github.io/Fabricated-Wiki/) with [Astro](https://astro.build) and
[Pagefind](https://pagefind.app) search for two projects: Fabricated, which runs Fabric mods on NeoForge and Forge, and
its twin, Fabricated-FML, for Forge and NeoForge mods on Fabric. It holds the design, the layout, the home page and the build. The content stays in
[Fabricated](https://github.com/cmdralph/Fabricated) and
[Fabricated-FML](https://github.com/cmdralph/Fabricated-FML) and is pulled in on every build, so it never drifts:

| Site | Comes from |
|:--|:--|
| Getting started, What works, Troubleshooting | The README's player sections, split by their headings. Getting started also takes the *Installing* sections of the `forge` and `forge-legacy` READMEs, and the loader versions from `docs/COMPATIBILITY.md` |
| Compatibility, Developer API, Changelog, Release notes | `docs/COMPATIBILITY.md`, `docs/API.md`, `docs/CHANGELOG.md`, `docs/releases/` |
| Internals | `docs/ARCHITECTURE.md`, `MIXINS.md`, `RESEARCH.md`, `FINDINGS.md`, `roadmap.md`, `PORTING.md`, and `CONTRIBUTING.md` |
| Fabricated-FML | Fabricated-FML's README |
| Home page, design and layout | This repo (`src/`) |

To change a page's text, edit it in its project: each page's *Edit page* link goes to its source.

## How it updates

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) checks out both projects' docs, runs
[`scripts/sync-docs.mjs`](scripts/sync-docs.mjs) and publishes to GitHub Pages: on every push here, once a day, and
by hand from *Actions → Deploy → Run workflow*. The build fails on any broken link or anchor
([`scripts/check-links.mjs`](scripts/check-links.mjs)), so a bad link is caught before it's published.

## Working on it locally

```sh
git clone https://github.com/cmdralph/Fabricated fabricated
git clone https://github.com/cmdralph/Fabricated-FML fabricated-fml
git -C fabricated worktree add ../fabricated-forge forge
git -C fabricated worktree add ../fabricated-forge-legacy forge-legacy
npm ci
npm run sync                               # generates the synced pages (they're git-ignored)
npm run dev                                # http://localhost:4321/Fabricated-Wiki/ (search works after npm run build)
```

| Where | What |
|:--|:--|
| `src/styles/global.css` | The design system: colours, type, spacing, buttons, prose, tables |
| `src/pages/index.astro` | The home page |
| `src/pages/[...slug].astro` | Every docs page: sidebar, content, table of contents, previous and next |
| `src/components/` | Header, footer, sidebar, search and icons |
| `src/lib/matrix.ts` | The interactive support matrix on the Compatibility page |
