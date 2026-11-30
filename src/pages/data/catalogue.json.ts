import { CATEGORIES, PRODUCTS } from '../../data/catalogue';

/** The catalogue for the browser (product page, cart, search): built from the same data as the pages. */
export function GET() {
  const body = {
    categories: CATEGORIES.map(({ id, name, slug }) => ({ id, name, slug })),
    products: PRODUCTS.map((p) => ({ id: p.id, n: p.name, b: p.brand, r: p.ref, p: p.price, d: p.description, i: p.image, t: p.thumb, c: p.categoryId })),
  };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
