import { ArrowDown } from 'lucide-react';
import { hero } from '../../content/hero';
import { SECTION_IDS } from '../../content/navigation';
import { site } from '../../content/site';
import { scrollToSection } from '../../shared/scrollToSection';
import { VectorPlaneBackground } from './VectorPlaneBackground';
import './hero.css';

/** Écran d'accueil plein écran : fond animé, logo, accroche et indicateur de scroll. */
export function HeroSection() {
  return (
    <section
      id={SECTION_IDS.hero}
      className="relative w-full h-screen min-h-[100svh] overflow-hidden flex items-center justify-center px-6"
    >
      <VectorPlaneBackground />

      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-2 sm:px-6 md:px-10 lg:px-16 flex flex-col md:flex-row items-center md:items-center justify-center md:justify-between gap-10 md:gap-12 animate-title-settle">
        <h1 className="shrink-0 flex justify-center md:justify-start">
          <img
            src={site.logos.icon}
            alt={site.name}
            width={2080}
            height={1520}
            className="w-[clamp(220px,28vw,390px)] h-auto select-none"
            draggable={false}
          />
        </h1>

        <p className="font-display font-normal text-center md:text-right text-[#f4f4f2] tracking-[0.04em] leading-[1.2] max-w-[15ch] text-[clamp(1.35rem,2.4vw,2.25rem)]">
          {hero.tagline}
        </p>
      </div>

      <button
        type="button"
        onClick={() => scrollToSection(SECTION_IDS.association)}
        aria-label={hero.scrollAriaLabel}
        className="group absolute bottom-6 sm:bottom-8 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2 py-2 px-4 text-[#f4f4f2]/50 hover:text-[#f4f4f2]/90 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#f4f4f2]/50"
      >
        <span className="text-[11px] uppercase tracking-[0.2em]">{hero.scrollLabel}</span>
        <ArrowDown aria-hidden="true" strokeWidth={1.5} className="w-3.5 h-3.5 animate-scroll-nudge" />
      </button>
    </section>
  );
}
