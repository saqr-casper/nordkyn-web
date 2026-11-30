import { esc, formatPrice, loadCatalogue, norm, type CProduct } from './store';

/** The search panel in the header: instant results over the whole catalogue. */
export function mountSearch(onOpen: () => void, onClose: () => void) {
  const root = document.querySelector<HTMLElement>('[data-search]');
  if (!root) return;
  const input = root.querySelector<HTMLInputElement>('[data-search-input]')!;
  const out = root.querySelector<HTMLElement>('[data-search-results]')!;
  const hint = out.innerHTML;
  let active = 0;
  let links: HTMLAnchorElement[] = [];

  const open = () => {
    root.hidden = false;
    requestAnimationFrame(() => root.classList.add('is-open'));
    document.body.classList.add('search-open');
    onOpen();
    setTimeout(() => input.focus(), 30);
    loadCatalogue();
  };
  const close = () => {
    root.classList.remove('is-open');
    document.body.classList.remove('search-open');
    onClose();
    setTimeout(() => (root.hidden = true), 300);
  };
  document.querySelectorAll('[data-search-open]').forEach((b) => b.addEventListener('click', open));
  root.querySelectorAll('[data-search-close]').forEach((b) => b.addEventListener('click', close));
  addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName);
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) {
      e.preventDefault();
      open();
    } else if (e.key === 'Escape' && !root.hidden) close();
  });

  const score = (p: CProduct, cat: string, terms: string[]) => {
    const name = norm(p.n);
    const all = `${name} ${norm(p.b)} ${norm(cat)}`;
    if (!terms.every((t) => all.includes(t))) return -1;
    let s = 0;
    for (const t of terms) {
      if (name.startsWith(t)) s += 3;
      else if (new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(name)) s += 2;
      else if (name.includes(t)) s += 1;
    }
    return s;
  };

  const highlight = (i: number) => {
    active = i;
    links.forEach((a, k) => a.classList.toggle('is-active', k === i));
    links[i]?.scrollIntoView({ block: 'nearest' });
  };

  const render = async () => {
    const q = input.value.trim();
    if (!q) {
      out.innerHTML = hint;
      links = [];
      return;
    }
    const { products, categories } = await loadCatalogue();
    const catName = (id: number) => categories.find((c) => c.id === id)?.name ?? '';
    const terms = norm(q).split(/\s+/).filter(Boolean);
    const hits = products
      .map((p) => ({ p, s: score(p, catName(p.c), terms) }))
      .filter((h) => h.s >= 0)
      .sort((a, b) => b.s - a.s);
    if (!hits.length) {
      out.innerHTML = `<p class="search__hint">Aucun résultat pour « ${esc(q)} ». Essayez un autre mot ou une marque.</p>`;
      links = [];
      return;
    }
    out.innerHTML =
      hits
        .slice(0, 8)
        .map(
          ({ p }) => `<a class="search__item" href="/produit.html?id=${p.id}">
            <span class="search__thumb">${p.t ? `<img src="${esc(p.t)}" alt="" loading="lazy">` : ''}</span>
            <span class="search__name"><strong>${esc(p.n)}</strong><small>${esc([p.b, catName(p.c)].filter(Boolean).join(' · '))}</small></span>
            <b>${formatPrice(p.p)}</b>
          </a>`,
        )
        .join('') +
      `<a class="search__all" href="/?q=${encodeURIComponent(q)}#produits">Voir les ${hits.length} résultat${hits.length > 1 ? 's' : ''} dans le catalogue <span aria-hidden="true">→</span></a>`;
    links = [...out.querySelectorAll<HTMLAnchorElement>('a')];
    highlight(0);
  };
  let t = 0;
  input.addEventListener('input', () => {
    clearTimeout(t);
    t = window.setTimeout(render, 80);
  });
  input.addEventListener('keydown', (e) => {
    if (!links.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      highlight((active + 1) % links.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      highlight((active - 1 + links.length) % links.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      links[active]?.click();
    }
  });
}
