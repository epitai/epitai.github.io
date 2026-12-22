import type { MouseEvent } from 'react';
import { NAV_LINKS } from '../../content/navigation';
import { site } from '../../content/site';
import { scrollToSection } from '../../shared/scrollToSection';

/** Colonne gauche du footer : logo, description et liens de navigation. */
export function FooterBrand() {
  const handleNavClick = (e: MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    scrollToSection(targetId);
  };

  return (
    <div className="flex flex-col justify-between gap-10 pb-10 md:pb-4 md:pr-12 lg:pr-16">
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-4">
          <img
            src={site.logos.mark}
            alt={`Logo ${site.name}`}
            width={2080}
            height={1520}
            className="w-11 sm:w-12 h-auto opacity-95 select-none"
            draggable={false}
          />
          <span className="font-display font-normal text-2xl sm:text-[1.75rem] tracking-[0.1em] text-[#f4f4f2]">
            {site.name}
          </span>
        </div>

        <p className="max-w-[38ch] text-[14px] leading-[1.6] text-[#f4f4f2]/76">{site.shortDescription}</p>
      </div>

      <div className="flex flex-col gap-3">
        <span className="text-[11.5px] tracking-[0.16em] text-[#f4f4f2]/40">Navigation</span>
        <nav
          aria-label="Navigation du pied de page"
          className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[13.5px] text-[#f4f4f2]/72"
        >
          {NAV_LINKS.map((link, idx) => (
            <span key={link.target} className="inline-flex items-center gap-2.5">
              <a
                href={`#${link.target}`}
                onClick={(e) => handleNavClick(e, link.target)}
                className="whitespace-nowrap hover:text-[#f4f4f2] hover:underline underline-offset-4 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#f4f4f2]/50"
              >
                {link.label}
              </a>
              {idx < NAV_LINKS.length - 1 && (
                <span aria-hidden="true" className="text-[#f4f4f2]/25">
                  ·
                </span>
              )}
            </span>
          ))}
        </nav>
      </div>
    </div>
  );
}
