import { useEffect, useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { destroySmoothScroll, initSmoothScroll, jumpToTop, scrollToTop } from '../smoothScroll';

// Elements that fade and slide up as they scroll into view
const SELECTOR = 'main > *, main > section > *, footer > div:last-of-type > *, [data-reveal-group] > *';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function reveal(el, delay) {
  el.style.transitionDelay = `${delay}ms`;
  el.setAttribute('data-in', '');
  // once it has arrived, hand the element back to its normal styles (hover effects etc.)
  setTimeout(() => {
    el.removeAttribute('data-reveal');
    el.removeAttribute('data-in');
    el.style.transitionDelay = '';
  }, 900 + delay);
}

// Mounted once: smooth scrolling, scroll-reveal animations, scroll-to-top on page change, back-to-top button
export default function ScrollEffects() {
  const { pathname } = useLocation();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    initSmoothScroll();
    return destroySmoothScroll;
  }, []);

  // every new page starts at the top
  useEffect(() => { jumpToTop(); }, [pathname]);

  useEffect(() => {
    const on = () => setShowTop(window.scrollY > 600);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  // scroll-reveal (runs before the first paint so nothing flashes)
  useLayoutEffect(() => {
    if (reduced()) return undefined;

    const io = new IntersectionObserver(
      (entries) => {
        let i = 0;
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          reveal(e.target, Math.min(i++ * 70, 280)); // gentle stagger for items that appear together
        });
      },
      { rootMargin: '0px 0px -40px 0px' }
    );

    const tag = (el) => {
      if (el.hasAttribute('data-reveal') || el.hasAttribute('data-no-reveal') || el.closest('[data-no-reveal]')) return;
      if (['SCRIPT', 'STYLE'].includes(el.tagName) || getComputedStyle(el).position === 'fixed') return;
      if (el.getBoundingClientRect().height === 0) return;
      el.setAttribute('data-reveal', '');
      io.observe(el);
    };
    const tagTree = (root) => {
      if (root.nodeType !== 1) return;
      if (root.matches(SELECTOR)) tag(root);
      root.querySelectorAll(SELECTOR).forEach(tag);
    };

    tagTree(document.body);
    const mo = new MutationObserver((records) => records.forEach((r) => r.addedNodes.forEach(tagTree)));
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      io.disconnect();
      document.querySelectorAll('[data-reveal]').forEach((el) => { el.removeAttribute('data-reveal'); el.removeAttribute('data-in'); });
    };
  }, []);

  return (
    <button onClick={scrollToTop} aria-label="Back to top" tabIndex={showTop ? 0 : -1}
      className={`fixed bottom-6 right-6 z-[1000] flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#F2527A] to-[#A8123C] text-white shadow-lg shadow-brand/40 ring-1 ring-white/30 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand/50 ${showTop ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'}`}>
      <ArrowUp size={20} />
    </button>
  );
}
