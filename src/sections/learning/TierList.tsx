import type { LearningTier } from '../../content/learning';
import { cx } from '../../shared/cx';
import { TIER_THEMES } from './tierTheme';

interface TierListProps {
  /** Niveaux du bas vers le haut (01 → 03). */
  tiers: LearningTier[];
  activeTier: number | null;
  onActiveTierChange: (tierIndex: number | null) => void;
}

/** Liste verticale des niveaux, affichée du haut (03) vers le bas (01) pour s'aligner sur la pyramide. */
export function TierList({ tiers, activeTier, onActiveTierChange }: TierListProps) {
  const hasSelection = activeTier !== null;
  const rowsTopToBottom = tiers.map((tier, tierIndex) => ({ tier, tierIndex })).reverse();

  return (
    <div className="relative w-full md:w-[46%] flex flex-col justify-center">
      {rowsTopToBottom.map(({ tier, tierIndex }, row) => {
        const theme = TIER_THEMES[tierIndex];
        const isActive = activeTier === tierIndex;
        const isDimmed = hasSelection && !isActive;
        const isFirst = row === 0;
        const isLast = row === rowsTopToBottom.length - 1;

        return (
          <div
            key={tier.number}
            onMouseEnter={() => onActiveTierChange(tierIndex)}
            onMouseLeave={() => onActiveTierChange(null)}
            onFocus={() => onActiveTierChange(tierIndex)}
            onBlur={() => onActiveTierChange(null)}
            tabIndex={0}
            className="group relative flex items-stretch cursor-default outline-none focus-visible:ring-1 focus-visible:ring-[#f4f4f2]/40"
          >
            {/* Connecteur : colonne verticale + traits horizontaux + point coloré */}
            <div aria-hidden="true" className="relative flex items-center shrink-0 w-7 md:w-[68px] mr-4 md:mr-5">
              <span
                className={cx(
                  'absolute left-[5px] md:left-10 w-px bg-[#f4f4f2]/14',
                  isFirst ? 'top-1/2 bottom-0' : isLast ? 'top-0 bottom-1/2' : 'top-0 bottom-0',
                )}
              />
              <span
                className={cx(
                  'hidden md:block h-px w-10 transition-all duration-300',
                  isActive ? theme.lineActiveClass : isDimmed ? 'bg-[#f4f4f2]/8' : 'bg-[#f4f4f2]/18',
                )}
              />
              <span
                className={cx(
                  'relative z-10 w-2 h-2 rounded-full ml-[1.5px] md:-ml-1 shrink-0 transition-all duration-300',
                  theme.dotClass,
                  isActive ? 'scale-125 opacity-100' : isDimmed ? 'scale-100 opacity-35' : 'scale-100 opacity-85',
                )}
              />
              <span
                className={cx(
                  'hidden md:block h-px w-6 transition-all duration-300',
                  isActive ? theme.lineActiveClass : isDimmed ? 'bg-[#f4f4f2]/6' : 'bg-[#f4f4f2]/14',
                )}
              />
            </div>

            {/* Texte du niveau */}
            <div
              className={cx(
                'flex-1 py-4 sm:py-5 flex flex-col gap-1.5 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none',
                isActive ? 'translate-x-1.5' : 'translate-x-0',
                isDimmed ? 'opacity-25' : 'opacity-100',
              )}
            >
              <span
                className={cx(
                  'text-xs tracking-[0.14em] font-medium transition-colors duration-300',
                  theme.labelClass,
                  isActive ? 'brightness-125' : 'brightness-100',
                )}
              >
                {tier.number}
              </span>
              <h3 className="font-display font-normal text-[#f4f4f2] text-[clamp(1.1rem,1.65vw,1.35rem)] leading-[1.25] tracking-[0.03em] text-balance">
                {tier.title}
              </h3>
              <p
                className={cx(
                  'text-[13px] sm:text-sm leading-[1.58] max-w-[46ch] tracking-[0.015em] transition-colors duration-300',
                  isActive ? 'text-[#f4f4f2]/88' : 'text-[#f4f4f2]/65',
                )}
              >
                {tier.description}
              </p>
              <p
                className={cx(
                  'text-xs tracking-[0.04em] pt-0.5 transition-colors duration-300',
                  isActive ? 'text-[#f4f4f2]/70' : 'text-[#f4f4f2]/45',
                )}
              >
                {tier.topics.join(' · ')}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
