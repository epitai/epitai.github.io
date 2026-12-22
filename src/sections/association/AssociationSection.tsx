import { association } from '../../content/association';
import { SECTION_IDS } from '../../content/navigation';
import { SectionHeading } from '../../shared/SectionHeading';
import { PillarGrid } from './PillarGrid';

/** Section « L'Association » : les 3 piliers puis la présentation centrale. */
export function AssociationSection() {
  return (
    <section
      id={SECTION_IDS.association}
      className="w-full px-6 sm:px-10 md:px-16 pt-14 md:pt-20 pb-16 md:pb-24 scroll-mt-16 flex flex-col items-center gap-12 md:gap-16 border-t border-[#f4f4f2]/8"
    >
      <SectionHeading title={association.title} />
      <PillarGrid pillars={association.pillars} />

      <div className="w-full max-w-4xl border-t border-b border-[#f4f4f2]/10 py-10 sm:py-14 flex flex-col gap-8">
        <h3 className="font-display font-normal text-center text-[#f4f4f2] tracking-[0.04em] leading-[1.25] text-[clamp(1.5rem,2.6vw,2rem)] text-balance">
          {association.overview.title}
        </h3>

        <ol className="flex flex-col divide-y divide-[#f4f4f2]/8">
          {association.overview.paragraphs.map((text, idx) => (
            <li key={idx} className="flex items-baseline gap-4 sm:gap-6 py-5 first:pt-0 last:pb-0">
              <span className="font-display text-sm sm:text-base tracking-[0.14em] tabular-nums text-[#f4f4f2]/45 shrink-0">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <p className="text-[15px] sm:text-[16px] md:text-[17px] leading-[1.75] tracking-[0.012em] text-[#f4f4f2]/80">
                {text}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
