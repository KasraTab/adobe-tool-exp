import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Scrolls the track so the slide at `index` is aligned to the start.
 * @param {Element} track The scrollable slides container
 * @param {number} index The target slide index
 */
function goToSlide(track, index) {
  const slides = [...track.children];
  const target = slides[index];
  if (!target) return;
  track.scrollTo({ left: target.offsetLeft - track.offsetLeft, behavior: 'smooth' });
}

/**
 * Returns the index of the slide currently closest to the track's start edge.
 * @param {Element} track The scrollable slides container
 * @returns {number} The active slide index
 */
function getActiveIndex(track) {
  const slides = [...track.children];
  const scrollPos = track.scrollLeft;
  let closest = 0;
  let min = Infinity;
  slides.forEach((slide, i) => {
    const distance = Math.abs((slide.offsetLeft - track.offsetLeft) - scrollPos);
    if (distance < min) {
      min = distance;
      closest = i;
    }
  });
  return closest;
}

/**
 * Updates the active state of navigation dots and disabled state of arrows.
 * @param {Element} block The carousel block
 */
function updateControls(block) {
  const track = block.querySelector('.carousel-track');
  const active = getActiveIndex(track);
  const total = track.children.length;

  block.querySelectorAll('.carousel-dot').forEach((dot, i) => {
    const selected = i === active;
    dot.classList.toggle('active', selected);
    dot.setAttribute('aria-selected', selected);
    dot.setAttribute('tabindex', selected ? '0' : '-1');
  });

  const prev = block.querySelector('.carousel-arrow-prev');
  const next = block.querySelector('.carousel-arrow-next');
  if (prev) prev.disabled = active === 0;
  if (next) next.disabled = active >= total - 1;
}

/**
 * Builds the optional header (title, description, CTA) from a leading row that
 * has no image. Returns the header element, or null if the row is a slide.
 * @param {Element} row The candidate first row
 * @returns {Element|null} The header element or null
 */
function buildHeader(row) {
  // A header row is a single-cell row with text and no image.
  if (row.children.length !== 1 || row.querySelector('img')) return null;
  const cell = row.firstElementChild;
  if (!cell.textContent.trim()) return null;

  const header = document.createElement('div');
  header.className = 'carousel-header';

  const intro = document.createElement('div');
  intro.className = 'carousel-intro';

  // Heading → title; the CTA is the last link; other text → description.
  const heading = cell.querySelector('h1, h2, h3, h4, h5, h6');
  if (heading) {
    heading.classList.add('carousel-title');
    intro.append(heading);
  }
  [...cell.querySelectorAll('p')].forEach((p) => {
    if (p.querySelector('a') && p.textContent.trim() === p.querySelector('a').textContent.trim()) return;
    p.classList.add('carousel-desc');
    intro.append(p);
  });
  header.append(intro);

  // A standalone link becomes the "Discover more items" CTA.
  const ctaLink = cell.querySelector('p > a:only-child, a.button');
  if (ctaLink) {
    ctaLink.classList.add('carousel-cta');
    (ctaLink.closest('p') || ctaLink).classList.remove('button-container');
    header.append(ctaLink);
  }

  return header;
}

/**
 * loads and decorates the carousel
 * @param {Element} block The carousel block element
 */
export default function decorate(block) {
  // 1. Extract an optional header from a leading text-only row
  const rows = [...block.children];
  let header = null;
  if (rows.length) {
    header = buildHeader(rows[0]);
    if (header) rows.shift();
  }

  // 2. Transform remaining rows into slides on a scrollable track
  const track = document.createElement('ul');
  track.className = 'carousel-track';

  rows.forEach((row) => {
    const slide = document.createElement('li');
    slide.className = 'carousel-slide';
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', 'slide');
    while (row.firstElementChild) slide.append(row.firstElementChild);
    [...slide.children].forEach((div) => {
      // A cell is the image cell when its only meaningful content is an image
      // (either a <picture> or a bare <img>, optionally wrapped in a <p>).
      if (div.querySelector('img') && !div.textContent.trim()) div.className = 'carousel-slide-image';
      else div.className = 'carousel-slide-body';
    });
    track.append(slide);
  });

  // Optimize images (handles both <picture> and bare <img>)
  track.querySelectorAll('img').forEach((img) => {
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    (img.closest('picture') || img).replaceWith(optimized);
  });

  // Build the UFS tile structure inside each slide
  [...track.children].forEach((slide) => {
    const imageCell = slide.querySelector('.carousel-slide-image');
    const bodyCell = slide.querySelector('.carousel-slide-body');

    // Favorite heart overlay on the image (UFS tile pattern)
    if (imageCell) {
      const fav = document.createElement('button');
      fav.className = 'carousel-slide-fav';
      fav.type = 'button';
      fav.setAttribute('aria-label', 'Add to favourites');
      fav.setAttribute('aria-pressed', 'false');
      fav.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
      fav.addEventListener('click', () => {
        const active = fav.classList.toggle('active');
        fav.setAttribute('aria-pressed', active);
      });
      imageCell.append(fav);
    }

    // In the body, the first strong/heading is the title; remaining text is meta.
    if (bodyCell) {
      const titleSource = bodyCell.querySelector('strong, h1, h2, h3, h4, h5, h6');
      if (titleSource) {
        const title = document.createElement('h3');
        title.className = 'carousel-slide-title';
        title.textContent = titleSource.textContent;
        (titleSource.closest('p') || titleSource).replaceWith(title);
      }
      bodyCell.querySelectorAll('p').forEach((p) => p.classList.add('carousel-slide-meta'));
    }
  });

  const slideCount = track.children.length;
  const trackWrap = document.createElement('div');
  trackWrap.className = 'carousel-track-wrap';
  trackWrap.append(track);
  block.replaceChildren();
  if (header) block.append(header);
  block.append(trackWrap);

  // Single slide: no controls needed
  if (slideCount <= 1) return;

  // UFS chevron icon (points right; flipped for prev via CSS)
  const chevron = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 2 8 6 4 10"/></svg>';

  // 3. Build dot indicators (left side of the footer)
  const dots = document.createElement('div');
  dots.className = 'carousel-dots';
  dots.setAttribute('role', 'tablist');
  dots.setAttribute('aria-label', 'Choose slide to display');

  [...track.children].forEach((slide, i) => {
    slide.setAttribute('aria-label', `Slide ${i + 1} of ${slideCount}`);
    const dot = document.createElement('button');
    dot.className = 'carousel-dot';
    dot.type = 'button';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', `Slide ${i + 1}`);
    dot.addEventListener('click', () => goToSlide(track, i));
    dots.append(dot);
  });

  // 4. Build navigation arrows (right side of the footer)
  const arrows = document.createElement('div');
  arrows.className = 'carousel-arrows';

  const prevBtn = document.createElement('button');
  prevBtn.className = 'carousel-arrow carousel-arrow-prev';
  prevBtn.type = 'button';
  prevBtn.setAttribute('aria-label', 'Previous items');
  prevBtn.innerHTML = chevron;

  const nextBtn = document.createElement('button');
  nextBtn.className = 'carousel-arrow carousel-arrow-next';
  nextBtn.type = 'button';
  nextBtn.setAttribute('aria-label', 'Next items');
  nextBtn.innerHTML = chevron;

  arrows.append(prevBtn, nextBtn);

  // 5. Assemble the footer: dots left, arrows right
  const foot = document.createElement('div');
  foot.className = 'carousel-foot';
  foot.append(dots, arrows);
  block.append(foot);

  // 6. Wire up interactions
  prevBtn.addEventListener('click', () => goToSlide(track, getActiveIndex(track) - 1));
  nextBtn.addEventListener('click', () => goToSlide(track, getActiveIndex(track) + 1));

  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToSlide(track, getActiveIndex(track) - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToSlide(track, getActiveIndex(track) + 1);
    }
  });

  // 5. Keep controls in sync with scroll position
  let scrollTimer;
  track.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => updateControls(block), 100);
  }, { passive: true });

  updateControls(block);
}
