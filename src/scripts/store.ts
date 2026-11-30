/**
 * The shop in the browser: the catalogue (one cached JSON, built from the same data as the pages),
 * the cart, and the small "added" toast.
 *
 * The cart keeps the current site's format — localStorage "panier", lines of
 * { id, nom, prix, marque, quantite } — so carts carry over and the order endpoint (/commandes)
 * receives exactly what it receives today.
 */

export type CProduct = {
  id: number;
  n: string; // name
  b: string; // brand
  r: string; // reference
  p: number; // price, MAD
  d: string; // description
  i: string | null; // image
  t: string | null; // thumbnail
  c: number; // category id
};
export type CCategory = { id: number; name: string; slug: string };
export type Catalogue = { products: CProduct[]; categories: CCategory[] };

let cache: Promise<Catalogue> | null = null;
export const loadCatalogue = () => (cache ??= fetch('/data/catalogue.json').then((r) => r.json() as Promise<Catalogue>));

const fmt = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const formatPrice = (n: number) => `${fmt.format(n)} MAD`;
export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// ───────── Cart ─────────

export type Line = { id: number; nom: string; prix: string; marque: string | null; quantite: number };
const KEY = 'panier';

export function readCart(): Line[] {
  let raw: unknown = [];
  try {
    raw = JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {}
  if (!Array.isArray(raw)) return [];
  // The current site adds a new line per click: merge them by product.
  const lines: Line[] = [];
  for (const l of raw as Line[]) {
    if (!l || l.id == null) continue;
    const q = Math.max(1, Number(l.quantite) || 1);
    const same = lines.find((x) => String(x.id) === String(l.id));
    if (same) same.quantite += q;
    else lines.push({ id: Number(l.id), nom: String(l.nom ?? ''), prix: String(l.prix ?? '0'), marque: l.marque ?? null, quantite: q });
  }
  return lines;
}

export function writeCart(lines: Line[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {}
  updateBadges(lines);
  window.dispatchEvent(new CustomEvent('cartchange', { detail: lines }));
}

export function addToCart(p: CProduct, qty = 1) {
  const lines = readCart();
  const same = lines.find((l) => l.id === p.id);
  if (same) same.quantite += qty;
  else lines.push({ id: p.id, nom: p.n, prix: p.p.toFixed(2), marque: p.b || null, quantite: qty });
  writeCart(lines);
  toast(p, qty);
}

export function setQuantity(id: number, q: number) {
  const lines = readCart();
  const l = lines.find((x) => x.id === id);
  if (l) l.quantite = Math.max(1, Math.min(999, Math.round(q)));
  writeCart(lines);
}

export function removeFromCart(id: number) {
  writeCart(readCart().filter((l) => l.id !== id));
}

export const cartCount = (lines = readCart()) => lines.reduce((s, l) => s + l.quantite, 0);
export const cartTotal = (lines = readCart()) => lines.reduce((s, l) => s + Number(l.prix) * l.quantite, 0);

export function updateBadges(lines = readCart()) {
  const n = cartCount(lines);
  document.querySelectorAll<HTMLElement>('[data-cart-count]').forEach((el) => {
    el.textContent = String(n);
    el.classList.toggle('is-on', n > 0);
  });
}

// ───────── Toast ─────────

let toastTimer = 0;
function toast(p: CProduct, qty: number) {
  const el = document.querySelector<HTMLElement>('[data-toast]');
  if (!el) return;
  el.innerHTML = `
    <span class="toast__img">${p.t ? `<img src="${esc(p.t)}" alt="">` : ''}</span>
    <span class="toast__text"><small>Ajouté au panier${qty > 1 ? ` · ${qty}` : ''}</small><strong>${esc(p.n)}</strong></span>
    <a class="toast__go" href="/panier.html">Voir le panier</a>`;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('is-on'), 3800);
  document.querySelectorAll('.cart-btn').forEach((b) => {
    b.classList.remove('is-bump');
    void (b as HTMLElement).offsetWidth;
    b.classList.add('is-bump');
  });
}

/** Any [data-add="<id>"] button on any page puts that product in the cart. */
export function wireAddButtons() {
  document.addEventListener('click', async (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-add]');
    if (!btn) return;
    e.preventDefault();
    const id = Number(btn.dataset.add);
    const qtyInput = btn.dataset.qty ? document.querySelector<HTMLInputElement>(btn.dataset.qty) : null;
    const { products } = await loadCatalogue();
    const p = products.find((x) => x.id === id);
    if (!p) return;
    addToCart(p, qtyInput ? Math.max(1, Number(qtyInput.value) || 1) : 1);
    btn.classList.add('is-added');
    setTimeout(() => btn.classList.remove('is-added'), 1200);
  });
}

/** A product card, the same markup as ProductCard.astro (for lists built in the browser). */
export function cardHTML(p: CProduct, catName = '') {
  const href = `/produit.html?id=${p.id}`;
  return `<article class="scard" data-product>
  <a class="scard__media" href="${href}" tabindex="-1" aria-hidden="true">
    ${p.b ? `<span class="scard__tag">${esc(p.b)}</span>` : ''}
    ${p.t ? `<img src="${esc(p.t)}" alt="" loading="lazy" decoding="async" width="440" height="440">` : `<img class="scard__none" src="/img/brand/mark.png" alt="">`}
  </a>
  <div class="scard__body">
    <div class="scard__kicker">${esc(catName)}</div>
    <h3 class="scard__title"><a href="${href}">${esc(p.n)}</a></h3>
    <div class="scard__foot">
      <span class="price">${formatPrice(p.p)}</span>
      <button class="scard__add" type="button" data-add="${p.id}" aria-label="Ajouter « ${esc(p.n)} » au panier"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
    </div>
  </div>
</article>`;
}
