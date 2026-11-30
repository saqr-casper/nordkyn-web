import rawProducts from './catalogue/produits.json';
import rawCategories from './catalogue/categories.json';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The shop's catalogue, read from a snapshot of the live endpoints (/produits, /categories).
 * `npm run sync` refreshes the snapshot from nordkyn.ma before a build.
 */

export type Category = {
  id: number;
  name: string;
  slug: string;
  text: string;
  image: string;
  count: number;
};

export type Product = {
  id: number;
  name: string;
  brand: string;
  ref: string;
  price: number;
  description: string;
  image: string | null;
  thumb: string | null;
  categoryId: number;
};

/** Card text and photo of each category, as on the current home page, in its order. */
const CATEGORY_INFO: Record<number, { text: string; image: string }> = {
  52: { text: 'Les accessoires indispensables à votre pratique.', image: 'accessoires' },
  2: { text: 'Matériaux pour la protection et la restauration dentaire.', image: 'ciments-et-fonds-de-cavite' },
  3: { text: 'Matériaux et accessoires pour la prise d’empreintes.', image: 'empreintes-et-accessoires' },
  4: { text: 'Instruments et produits dédiés aux traitements endodontiques.', image: 'endodontie' },
  1: { text: 'Instruments rotatifs pour les soins dentaires.', image: 'fraises' },
  5: { text: 'Équipements destinés à l’aménagement du cabinet dentaire.', image: 'equipement' },
  8: { text: 'Produits pour l’hygiène et la désinfection au cabinet.', image: 'hygiene' },
  53: { text: 'Instruments pour les soins et les actes dentaires.', image: 'instrumentation' },
  54: { text: 'Matériaux et matériel pour le laboratoire dentaire.', image: 'laboratoire' },
  9: { text: 'Produits et accessoires pour les restaurations dentaires.', image: 'obturation-et-accessoires' },
  6: { text: 'Produits et accessoires pour les traitements orthodontiques.', image: 'orthodontie' },
  7: { text: 'Équipements complémentaires pour le cabinet dentaire.', image: 'equipement' },
  10: { text: 'Produits et instruments pour la prévention bucco-dentaire.', image: 'prophylaxie' },
  11: { text: 'Consommables jetables pour les soins dentaires.', image: 'usage-unique' },
};
// Integer keys lose their order in an object, so the display order is spelled out.
const ORDER = [52, 2, 3, 4, 1, 5, 8, 53, 54, 9, 6, 7, 10, 11];

/** Brand names as the manufacturers write them (the catalogue mixes "bisco" and "Bisco"). */
const BRAND_NAMES: Record<string, string> = {
  '3m': '3M',
  'alpha dent': 'Alpha Dent',
  aseptonet: 'Aseptonet',
  bms: 'BMS',
  'd-tech': 'D-Tech',
  dmg: 'DMG',
  'dento-viractis': 'Dento-Viractis',
  fgm: 'FGM',
  gc: 'GC',
  'gen endo': 'Gen Endo',
  'i-dental': 'I-Dental',
  'meta biomed': 'Meta Biomed',
  sdi: 'SDI',
  'bien air': 'Bien-Air',
  'tor vm': 'TOR VM',
  vitaa: 'VITA',
};
const brandName = (raw: string | null) => {
  const b = (raw ?? '').trim();
  if (!b) return '';
  return BRAND_NAMES[b.toLowerCase()] ?? b.charAt(0).toUpperCase() + b.slice(1).toLowerCase();
};

/** Obvious typos in product names, corrected for display. */
const NAME_FIXES: [RegExp, string][] = [
  [/Ivolcar/g, 'Ivoclar'],
  [/INTRODUTION/g, 'INTRODUCTION'],
  [/SIDEBPORT/g, 'SIDEPORT'],
  [/\s{2,}/g, ' '],
];
const fixName = (s: string) => NAME_FIXES.reduce((t, [re, to]) => t.replace(re, to), s.trim());

export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const hasImage = (file: string | null) => !!file && existsSync(join(process.cwd(), 'public/img/products', file));

export const PRODUCTS: Product[] = rawProducts.map((p) => {
  const ok = hasImage(p.image);
  return {
    id: p.id,
    name: fixName(p.nom),
    brand: brandName(p.marque),
    ref: (p.reference ?? '').trim(),
    price: Number(p.prix),
    description: (p.description ?? '').trim(),
    image: ok ? `/img/products/${p.image}` : null,
    thumb: ok ? `/img/products/s/${p.image}` : null,
    categoryId: p.categorie_id,
  };
});

export const CATEGORIES: Category[] = rawCategories
  .filter((c) => CATEGORY_INFO[c.id])
  .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id))
  .map((c) => ({
    id: c.id,
    name: c.nom,
    slug: slugify(c.nom),
    text: CATEGORY_INFO[c.id].text,
    image: `/img/categories/${CATEGORY_INFO[c.id].image}.webp`,
    count: PRODUCTS.filter((p) => p.categoryId === c.id).length,
  }));

export const categoryOf = (p: Product) => CATEGORIES.find((c) => c.id === p.categoryId);
export const categoryHref = (c: Category) => `/categorie/${c.slug}.html`;
export const productHref = (p: { id: number }) => `/produit.html?id=${p.id}`;

/** Brands in the catalogue, most represented first. */
export const BRANDS = Object.entries(
  PRODUCTS.reduce<Record<string, number>>((acc, p) => {
    if (p.brand) acc[p.brand] = (acc[p.brand] ?? 0) + 1;
    return acc;
  }, {}),
)
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .map(([name, count]) => ({ name, count }));

const fmt = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const formatPrice = (n: number) => `${fmt.format(n)} MAD`;
