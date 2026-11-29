import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { scrollToSection, scrollToTop } from '../smoothScroll';

// Section links (Book a Ride, Safety & Verification) on the welcome page.
// On the welcome page they just scroll smoothly: no URL change, no extra browser-history entry.
// From any other page they open the welcome page once, which then scrolls to the section.
export default function useSectionNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const goTo = useCallback(
    (id) => {
      if (pathname === '/') scrollToSection(id);
      else navigate('/', { state: { scrollTo: id } });
    },
    [pathname, navigate]
  );

  // Clicking the logo while already on the welcome page scrolls back up instead of reloading
  const goHome = useCallback(
    (e) => {
      if (pathname === '/') {
        e.preventDefault();
        scrollToTop();
      }
    },
    [pathname]
  );

  return { goTo, goHome };
}
