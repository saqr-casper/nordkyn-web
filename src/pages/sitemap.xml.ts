import { CATEGORIES, PRODUCTS, categoryHref, productHref } from '../data/catalogue';

/** Every public page, every category and every product, for search engines. */
export function GET({ site }: { site: URL }) {
  const pages = ['/', '/a-propos.html', '/support.html', '/contact.html', '/cgv.html', '/confidentialite.html'];
  const urls = [...pages, ...CATEGORIES.map(categoryHref), ...PRODUCTS.map(productHref)].map((p) => new URL(p, site).href.replace(/&/g, '&amp;'));
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
