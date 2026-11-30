// Refreshes the catalogue snapshot from the live shop before a build:
//   npm run sync && npm run build
// Product photos that are new since the last sync are listed, to be added to public/img/products.
import { writeFileSync, existsSync } from 'node:fs';

const BASE = process.env.SHOP_URL || 'https://nordkyn.ma';
const get = async (path) => {
  const r = await fetch(`${BASE}/${path}`);
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
  return r.json();
};
const [produits, categories] = await Promise.all([get('produits'), get('categories')]);
writeFileSync('src/data/catalogue/produits.json', JSON.stringify(produits));
writeFileSync('src/data/catalogue/categories.json', JSON.stringify(categories));
const missing = produits.filter((p) => p.image && !existsSync(`public/img/products/${p.image}`)).map((p) => p.image);
console.log(`${produits.length} produits, ${categories.length} catégories.`);
if (missing.length) console.log(`Photos à ajouter dans public/img/products (et s/) :\n  ${missing.join('\n  ')}`);
