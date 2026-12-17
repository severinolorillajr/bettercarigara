import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import * as yaml from 'js-yaml';

const SITE = 'https://www.bettercarigara.org';

// Lists every page the menus link to, read from the same index.yaml files.
// New top-level routes in App.tsx must be added here by hand.
const sitemap = (): Plugin => ({
  name: 'sitemap',
  apply: 'build',
  generateBundle() {
    const paths = [
      '/',
      '/services',
      '/government',
      '/about',
      '/budget',
      '/audits',
      '/projects',
      '/procurement',
      '/officials',
    ];
    for (const section of ['services', 'government']) {
      for (const category of readdirSync(`content/${section}`)) {
        const index = yaml.load(
          readFileSync(`content/${section}/${category}/index.yaml`, 'utf8')
        ) as { pages: { slug: string }[] };
        paths.push(
          `/${section}/${category}`,
          ...index.pages.map(p => `/${section}/${category}/${p.slug}`)
        );
      }
    }
    const urls = paths.map(p => `  <url><loc>${SITE}${p}</loc></url>`);
    this.emitFile({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`,
    });
  },
});

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), sitemap()],
  assetsInclude: ['**/*.md'],
});
