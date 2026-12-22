import { useState } from 'react';
import { ArrowDown } from 'lucide-react';
import type { Pillar } from '../../content/association';
import { cx } from '../../shared/cx';
import { scrollToSection } from '../../shared/scrollToSection';

// Espacements selon la position de la colonne : gauche / milieu / droite
const COLUMN_PADDING = ['md:pr-9 lg:pr-12', 'md:px-9 lg:px-12', 'md:pl-9 lg:pl-12'];
const TOP_RULE_POSITION = [
  'left-0 right-9 lg:right-12',
  'left-9 right-9 lg:left-12 lg:right-12',
  'left-9 right-0 lg:left-12',
];

interface PillarGridProps {
  pillars: Pillar[];
}

/** Grille de 3 colonnes séparées par de fines lignes ; la colonne survolée est mise en avant. */
export function PillarGrid({ pillars }: PillarGridProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const hasHover = hoveredIdx !== null;

  return (
    <div className="w-full max-w-6xl border-t border-[#f4f4f2]/12 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#f4f4f2]/10">
      {pillars.map((pillar, idx) => {
        const isActive = hoveredIdx === idx;
        const isDimmed = hasHover && !isActive;
        const position = Math.min(idx, 2);

        return (
          <article
            key={pillar.number}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className={cx(
              'relative flex flex-col gap-4 py-8 md:py-10 transition-opacity duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none',
              COLUMN_PADDING[position],
              isDimmed ? 'opacity-50' : 'opacity-100',
            )}
          >
            {/* Fine ligne supérieure qui s'allume au survol */}
            <span
              aria-hidden="true"
              className={cx(
                'hidden md:block absolute -top-px h-px bg-[#f4f4f2] transition-opacity duration-300',
                TOP_RULE_POSITION[position],
                isActive ? 'opacity-75' : 'opacity-0',
              )}
            />

            <div className="flex items-baseline gap-3">
              <span
                className={cx(
                  'text-xs tracking-[0.14em] tabular-nums transition-colors duration-300',
                  isActive ? 'text-[#f4f4f2]/85' : 'text-[#f4f4f2]/40',
                )}
              >
                {pillar.number}
              </span>
              <h3 className="font-display font-normal text-[#f4f4f2] text-[clamp(1.2rem,1.8vw,1.5rem)] tracking-[0.04em] leading-[1.2]">
                {pillar.title}
              </h3>
            </div>

            <p
              className={cx(
                'text-[13.5px] sm:text-[14px] leading-[1.68] tracking-[0.015em] transition-colors duration-300',
                isActive ? 'text-[#f4f4f2]/88' : 'text-[#f4f4f2]/68',
              )}
            >
              {pillar.body}
            </p>

            {pillar.link && (
              <div className="mt-auto pt-5">
                <button
                  type="button"
                  onClick={() => scrollToSection(pillar.link!.target)}
                  className="group w-full flex items-center justify-between gap-3 rounded-sm border border-[#f4f4f2]/28 bg-[#f4f4f2]/[0.05] px-4 py-2.5 text-[13px] font-medium tracking-[0.03em] text-[#f4f4f2]/92 hover:border-[#f4f4f2]/60 hover:bg-[#f4f4f2]/[0.1] hover:text-[#f4f4f2] transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#f4f4f2]/70"
                >
                  <span>{pillar.link.label}</span>
                  <ArrowDown
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="w-4 h-4 shrink-0 text-[#f4f4f2]/70 group-hover:text-[#f4f4f2] transition-transform duration-200 group-hover:translate-y-0.5"
                  />
                </button>
              </div>
            )}

            {pillar.footnote && (
              <p className="mt-auto pt-4 border-t border-[#f4f4f2]/8 text-xs leading-[1.55] tracking-[0.015em] text-[#f4f4f2]/45">
                {pillar.footnote}
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}
