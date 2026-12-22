import { ArrowUp } from 'lucide-react';
import { SECTION_IDS } from '../../content/navigation';
import { site } from '../../content/site';
import { scrollToSection } from '../../shared/scrollToSection';
import { ContactCard } from './ContactCard';
import { FooterBrand } from './FooterBrand';
import './footer.css';

/** Pied de page : marque + navigation à gauche, carte de contact à droite, mentions en bas. */
export function Footer() {
  return (
    <footer className="footer-textured relative z-10 w-full overflow-hidden">
      <div className="footer-grid-overlay" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="w-full h-px bg-gradient-to-r from-transparent via-[#f4f4f2]/25 to-transparent"
      />

      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-10 md:px-16 pt-16 md:pt-20 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#f4f4f2]/10">
          <FooterBrand />
          <ContactCard />
        </div>

        <div className="mt-10 pt-6 border-t border-[#f4f4f2]/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs tracking-[0.04em] text-[#f4f4f2]/42">
          <p className="tabular-nums text-center sm:text-left">{site.copyright}</p>

          <button
            type="button"
            onClick={() => scrollToSection(SECTION_IDS.hero)}
            className="group inline-flex items-center gap-2 py-1 text-[#f4f4f2]/55 hover:text-[#f4f4f2] transition-colors duration-200 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#f4f4f2]/50"
          >
            <span>Haut de page</span>
            <ArrowUp
              aria-hidden="true"
              strokeWidth={1.5}
              className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-y-0.5"
            />
          </button>
        </div>

        <p className="mt-4 pt-4 border-t border-[#f4f4f2]/5 text-[11px] tracking-[0.03em] text-[#f4f4f2]/35 text-center sm:text-left">
          {site.legalNotice}
        </p>
      </div>
    </footer>
  );
}
