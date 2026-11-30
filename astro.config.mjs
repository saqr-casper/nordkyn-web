import { defineConfig } from 'astro/config';

// Pages build to /a-propos.html, /produit.html, /cgv.html…:
// the same addresses as the current site, so existing links and search results keep working.
export default defineConfig({
  site: 'https://nordkyn.ma',
  build: { format: 'file' },
  trailingSlash: 'never',
});
