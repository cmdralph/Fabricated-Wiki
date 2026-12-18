import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';
import { SITE, BASE, REPO, WIKI_REPO } from './site.config.mjs';

export default defineConfig({
  site: SITE,
  base: BASE || undefined,
  trailingSlash: 'always',
  integrations: [
    starlight({
      title: 'Fabricated',
      description: 'Run Fabric mods on NeoForge and Forge: install guides, compatibility, troubleshooting and the project docs.',
      logo: {
        dark: './src/assets/wordmark-dark.png',
        light: './src/assets/wordmark-light.png',
        alt: 'Fabricated',
        replacesTitle: true,
      },
      favicon: '/favicon.png',
      social: [{ icon: 'github', label: 'Fabricated on GitHub', href: REPO }],
      editLink: { baseUrl: `${WIKI_REPO}/edit/main/` },
      customCss: [
        '@fontsource/inter/400.css',
        '@fontsource/inter/600.css',
        '@fontsource/pixelify-sans/600.css',
        '@fontsource/pixelify-sans/700.css',
        '@fontsource/jetbrains-mono/400.css',
        './src/styles/theme.css',
      ],
      plugins: [starlightLinksValidator()],
      sidebar: [
        {
          label: 'Start here',
          items: [
            { slug: 'guide/getting-started' },
            { slug: 'guide/what-works' },
            { slug: 'guide/troubleshooting' },
          ],
        },
        {
          label: 'Reference',
          items: [
            { slug: 'reference/compatibility' },
            { slug: 'reference/api' },
            { slug: 'reference/changelog' },
            { label: 'Release notes', collapsed: true, items: [{ autogenerate: { directory: 'releases' } }] },
          ],
        },
        { label: 'Internals', items: [{ autogenerate: { directory: 'internals' } }] },
      ],
    }),
  ],
});
