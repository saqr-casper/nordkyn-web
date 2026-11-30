import { norm } from './store';

/**
 * The catalogue grid: every card is already in the page; search, category, brand and sort only
 * show, hide and reorder them, 24 at a time.
 */
export function mountShop(root: HTMLElement) {
  const grid = root.querySelector<HTMLElement>('.products')!;
  const cards = [...grid.querySelectorAll<HTMLElement>('[data-product]')];
  const input = root.querySelector<HTMLInputElement>('[data-shop-search]');
  const brandSel = root.querySelector<HTMLSelectElement>('[data-shop-brand]');
  const sortSel = root.querySelector<HTMLSelectElement>('[data-shop-sort]');
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-shop-cat]')];
  const countEl = root.querySelector<HTMLElement>('[data-shop-count]');
  const empty = root.querySelector<HTMLElement>('[data-shop-empty]');
  const more = root.querySelector<HTMLButtonElement>('[data-shop-more]');
  const PAGE = 24;
  let limit = PAGE;
  let cat = '';

  // Arriving with ?q=… (from the search panel) or ?categorie=… (a shared link).
  const params = new URLSearchParams(location.search);
  if (input && params.get('q')) input.value = params.get('q')!;
  const slug = params.get('categorie');
  const chip = chips.find((c) => c.dataset.slug === slug);
  if (chip) cat = chip.dataset.shopCat!;

  const apply = (reset = true) => {
    if (reset) limit = PAGE;
    const terms = norm(input?.value.trim() ?? '')
      .split(/\s+/)
      .filter(Boolean);
    const brand = brandSel?.value ?? '';
    const list = cards.filter(
      (c) => (!cat || c.dataset.cat === cat) && (!brand || c.dataset.brand === brand) && terms.every((t) => c.dataset.search!.includes(t)),
    );
    const sort = sortSel?.value ?? '';
    const by = {
      '': (a: HTMLElement, b: HTMLElement) => Number(a.dataset.order) - Number(b.dataset.order),
      'price-asc': (a: HTMLElement, b: HTMLElement) => Number(a.dataset.price) - Number(b.dataset.price),
      'price-desc': (a: HTMLElement, b: HTMLElement) => Number(b.dataset.price) - Number(a.dataset.price),
      name: (a: HTMLElement, b: HTMLElement) => a.dataset.search!.localeCompare(b.dataset.search!, 'fr'),
    }[sort as ''];
    list.sort(by);
    for (const c of cards) c.hidden = true;
    const frag = document.createDocumentFragment();
    list.forEach((c, i) => {
      c.hidden = i >= limit;
      c.style.setProperty('--i', String(i % PAGE));
      frag.append(c);
    });
    grid.append(frag);
    if (countEl) countEl.textContent = String(list.length);
    if (empty) empty.hidden = list.length > 0;
    if (more) more.hidden = list.length <= limit;
    chips.forEach((c) => {
      const on = c.dataset.shopCat === cat;
      c.classList.toggle('is-on', on);
      c.setAttribute('aria-selected', String(on));
      // Keep the chosen chip in view in the scrolling row (without moving the page).
      if (on && c.parentElement) c.parentElement.scrollTo({ left: c.offsetLeft - c.parentElement.offsetLeft - 24, behavior: 'smooth' });
    });
  };

  let t = 0;
  input?.addEventListener('input', () => {
    clearTimeout(t);
    t = window.setTimeout(() => apply(), 120);
  });
  brandSel?.addEventListener('change', () => apply());
  sortSel?.addEventListener('change', () => apply());
  chips.forEach((c) =>
    c.addEventListener('click', () => {
      cat = c.dataset.shopCat!;
      const url = new URL(location.href);
      if (c.dataset.slug) url.searchParams.set('categorie', c.dataset.slug);
      else url.searchParams.delete('categorie');
      history.replaceState(null, '', url);
      apply();
    }),
  );
  more?.addEventListener('click', () => {
    limit += PAGE;
    apply(false);
  });
  root.classList.add('is-live');
  apply();
}
