import { useEffect, useState } from 'react';
import { NAV_LINKS, SECTION_IDS, type NavLink, type SectionId } from '../../content/navigation';
import { cx } from '../../shared/cx';
import { scrollToSection } from '../../shared/scrollToSection';

/** Barre de navigation fixe ; le lien de la section visible est souligné. */
export function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeTarget, setActiveTarget] = useState<SectionId>(SECTION_IDS.hero);

  // Fond opaque dès qu'on a un peu défilé
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Synchronise le soulignement avec la section actuellement à l'écran
  useEffect(() => {
    const sections = NAV_LINKS.map((link) => document.getElementById(link.target)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntry = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        const match = visibleEntry && NAV_LINKS.find((link) => link.target === visibleEntry.target.id);
        if (match) setActiveTarget(match.target);
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.1, 0.35, 0.6] },
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  const handleClick = (link: NavLink) => {
    setActiveTarget(link.target);
    scrollToSection(link.target);
  };

  return (
    <header
      className={cx(
        'fixed top-0 left-0 right-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none',
        isScrolled
          ? 'bg-[#050506]/85 backdrop-blur-md border-b border-[#f4f4f2]/10'
          : 'bg-transparent border-b border-transparent',
      )}
    >
      <nav
        aria-label="Navigation principale"
        className="w-full max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-center gap-3.5 sm:gap-9"
      >
        {NAV_LINKS.map((link) => {
          const isActive = activeTarget === link.target;
          return (
            <button
              key={link.target}
              type="button"
              onClick={() => handleClick(link)}
              aria-current={isActive ? 'true' : undefined}
              className={cx(
                'relative py-2 px-1.5 sm:px-2 min-h-[40px] flex items-center text-[13px] sm:text-sm tracking-[0.06em] whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#f4f4f2]/60',
                isActive ? 'text-[#f4f4f2]' : 'text-[#f4f4f2]/60 hover:text-[#f4f4f2]',
              )}
            >
              {link.label}
              <span
                aria-hidden="true"
                className={cx(
                  'absolute left-2 right-2 bottom-1.5 h-px bg-[#f4f4f2] transition-opacity duration-200',
                  isActive ? 'opacity-80' : 'opacity-0',
                )}
              />
            </button>
          );
        })}
      </nav>
    </header>
  );
}
