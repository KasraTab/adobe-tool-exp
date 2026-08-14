import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * loads and decorates the cards (UFS Featured Products style)
 *
 * Authoring contract — one row per card with two cells:
 *   1. an image cell (image only)
 *   2. a body cell whose content maps to, in order:
 *        - an italic run (em)        → brand badge (optional, moved onto image)
 *        - a bold run or heading      → product title
 *        - a paragraph                → description
 *        - the last paragraph         → tag pill (optional, gets a cart action)
 *
 * @param {Element} block The cards block element
 */
export default function decorate(block) {
  const ul = document.createElement('ul');

  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    while (row.firstElementChild) li.append(row.firstElementChild);

    [...li.children].forEach((div) => {
      if (div.children.length === 1 && div.querySelector('picture')) div.className = 'cards-card-image';
      else div.className = 'cards-card-body';
    });

    const image = li.querySelector('.cards-card-image');
    const body = li.querySelector('.cards-card-body');

    // Decorate the image cell: brand badge (from a leading italic) + favorite button
    if (image) {
      const brandSource = body && body.querySelector('em');
      if (brandSource) {
        const brand = document.createElement('span');
        brand.className = 'cards-card-brand';
        brand.textContent = brandSource.textContent;
        image.append(brand);
        (brandSource.closest('p') || brandSource).remove();
      }

      const fav = document.createElement('button');
      fav.className = 'cards-card-fav';
      fav.type = 'button';
      fav.setAttribute('aria-label', 'Add to favourites');
      fav.setAttribute('aria-pressed', 'false');
      fav.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
      fav.addEventListener('click', () => {
        const active = fav.classList.toggle('active');
        fav.setAttribute('aria-pressed', active);
      });
      image.append(fav);
    }

    // Decorate the body: title, description, then a tag pill + cart action footer
    if (body) {
      const titleSource = body.querySelector('strong, h1, h2, h3, h4, h5, h6');
      if (titleSource) {
        const title = document.createElement('p');
        title.className = 'cards-card-title';
        title.textContent = titleSource.textContent;
        (titleSource.closest('p') || titleSource).replaceWith(title);
      }

      const paragraphs = [...body.querySelectorAll('p')].filter((p) => !p.classList.contains('cards-card-title'));
      const tagP = paragraphs.length > 1 ? paragraphs[paragraphs.length - 1] : null;

      paragraphs.forEach((p) => {
        if (p !== tagP) p.classList.add('cards-card-desc');
      });

      if (tagP) {
        const footer = document.createElement('div');
        footer.className = 'cards-card-footer';

        const tag = document.createElement('span');
        tag.className = 'cards-card-tag';
        tag.textContent = tagP.textContent;

        const action = document.createElement('button');
        action.className = 'cards-card-action';
        action.type = 'button';
        action.setAttribute('aria-label', 'Add to cart');
        action.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>';

        footer.append(tag, action);
        tagP.replaceWith(footer);
      }
    }

    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }])));
  block.replaceChildren(ul);
}
