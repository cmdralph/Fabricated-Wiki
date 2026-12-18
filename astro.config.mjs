import { defineConfig } from 'astro/config';
import { SITE, BASE } from './site.config.mjs';
import { rehypeWrapTables } from './src/lib/rehype-wrap-tables.mjs';

export default defineConfig({
  site: SITE,
  base: BASE || undefined,
  trailingSlash: 'always',
  markdown: {
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark-dimmed' }, defaultColor: false },
    rehypePlugins: [rehypeWrapTables],
  },
});
