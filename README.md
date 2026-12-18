<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cmdralph/Fabricated/main/.github/assets/banner-dark.png"><img src="https://raw.githubusercontent.com/cmdralph/Fabricated/main/.github/assets/banner-light.png" alt="Fabricated" width="100%"></picture>
</p>

<h3 align="center">Fabricated's docs and wiki</h3>

<p align="center">
  <a href="https://cmdralph.github.io/Fabricated-Wiki/"><b>Open the site</b></a>&nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="https://github.com/cmdralph/Fabricated"><b>Fabricated</b></a>&nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="https://github.com/cmdralph/Fabricated/issues/new?template=bug_report.yml"><b>Report a bug</b></a>
</p>

This repo builds the [docs site](https://cmdralph.github.io/Fabricated-Wiki/) with
[Astro Starlight](https://starlight.astro.build): the theme, the home page and the build. The content stays in
[Fabricated](https://github.com/cmdralph/Fabricated) and is pulled in on every build, so it never drifts:

| Site | Comes from |
|:--|:--|
| Getting started, What works, Troubleshooting | The README's player sections, split by their headings |
| Compatibility, Developer API, Changelog, Release notes | `docs/COMPATIBILITY.md`, `docs/API.md`, `docs/CHANGELOG.md`, `docs/releases/` |
| Internals | `docs/ARCHITECTURE.md`, `MIXINS.md`, `RESEARCH.md`, `FINDINGS.md`, `roadmap.md`, `PORTING.md`, and `CONTRIBUTING.md` |
| Home page, theme, layout | This repo (`src/`) |

To change a page's text, edit it in Fabricated: each page's *Edit page* link goes to its source.

## How it updates

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) checks out Fabricated's docs, runs
[`scripts/sync-docs.mjs`](scripts/sync-docs.mjs) and publishes to GitHub Pages: on every push here, once a day, and
by hand from *Actions → Deploy → Run workflow*. The build fails on any broken link or anchor, so a bad link is caught
before it's published.

## Working on it locally

```sh
git clone https://github.com/cmdralph/Fabricated ../Fabricated
npm ci
node scripts/sync-docs.mjs ../Fabricated   # generates the synced pages (they're git-ignored)
npm run dev                                # http://localhost:4321/Fabricated-Wiki/
```
