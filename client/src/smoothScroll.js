import Lenis from 'lenis';

// Smooth (eased) scrolling for the whole site. Native scrolling is kept for touch screens,
// maps, text areas, dropdown lists and modals, and for people who prefer reduced motion.
let lenis = null;
let rafId = 0;
let resizeObserver = null;
let resizeRaf = 0;
// Space kept above a section so the sticky navbar does not cover its heading
const HEADER_OFFSET = 88;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initSmoothScroll() {
  if (lenis || prefersReducedMotion()) return;
  lenis = new Lenis({
    duration: 1.05,
    easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
    prevent: (node) =>
      !!node.closest?.('.leaflet-container, .overflow-y-auto, .overflow-auto, textarea, select, [data-lenis-prevent]'),
  });
  const loop = (time) => {
    lenis?.raf(time);
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  // Pages differ in height (and content loads late), so re-measure whenever the page size changes.
  // Without this the scroll limit stays at the first page's height and the bottom can't be reached.
  resizeObserver = new ResizeObserver(() => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => lenis?.resize());
  });
  resizeObserver.observe(document.body);
}

export function destroySmoothScroll() {
  cancelAnimationFrame(rafId);
  cancelAnimationFrame(resizeRaf);
  resizeObserver?.disconnect();
  resizeObserver = null;
  lenis?.destroy();
  lenis = null;
}

// Smoothly scroll to a section of the current page without touching the URL or history.
// The target is worked out from the real scroll position (not from Lenis' internal value).
export function scrollToSection(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET);
  if (lenis) lenis.scrollTo(top, { duration: 1.15 });
  else window.scrollTo({ top, behavior: 'smooth' });
}

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { duration: 1.1 });
  else window.scrollTo({ top: 0, behavior: 'smooth' });
}

// New page: start at the top straight away (no animation)
export function jumpToTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  window.scrollTo({ top: 0, behavior: 'instant' });
}
