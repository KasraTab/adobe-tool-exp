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

  const prev = block.querySelector('.carousel-nav-prev');
  const next = block.querySelector('.carousel-nav-next');
  if (prev) prev.disabled = active === 0;
  if (next) next.disabled = active >= total - 1;
}

/**
 * loads and decorates the carousel
 * @param {Element} block The carousel block element
 */
export default function decorate(block) {
  // 1. Transform rows into slides on a scrollable track
  const track = document.createElement('ul');
  track.className = 'carousel-track';

  [...block.children].forEach((row) => {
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

  const slideCount = track.children.length;
  block.replaceChildren(track);

  // Single slide: no controls needed
  if (slideCount <= 1) return;

  // 2. Build navigation arrows
  const nav = document.createElement('div');
  nav.className = 'carousel-nav';

  const prevBtn = document.createElement('button');
  prevBtn.className = 'carousel-nav-prev';
  prevBtn.type = 'button';
  prevBtn.setAttribute('aria-label', 'Previous slide');

  const nextBtn = document.createElement('button');
  nextBtn.className = 'carousel-nav-next';
  nextBtn.type = 'button';
  nextBtn.setAttribute('aria-label', 'Next slide');

  nav.append(prevBtn, nextBtn);

  // 3. Build dot indicators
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

  block.append(nav, dots);

  // 4. Wire up interactions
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
