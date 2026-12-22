import { useState } from 'react';
import { learning } from '../../content/learning';
import { SECTION_IDS } from '../../content/navigation';
import { SectionHeading } from '../../shared/SectionHeading';
import { Pyramid3D } from './Pyramid3D';
import { TierList } from './TierList';

/** Section « Apprentissage » : pyramide 3D à gauche, liste des niveaux à droite, synchronisées au survol. */
export function LearningSection() {
  const [activeTier, setActiveTier] = useState<number | null>(null);

  return (
    <section
      id={SECTION_IDS.learning}
      className="w-full px-6 sm:px-10 md:px-16 pt-12 md:pt-16 pb-20 sm:pb-24 scroll-mt-16 flex flex-col items-center gap-6 sm:gap-8 border-t border-[#f4f4f2]/8"
    >
      <SectionHeading title={learning.title} subtitle={learning.subtitle} />

      <div className="w-full max-w-6xl flex flex-col md:flex-row items-center gap-8 md:gap-4">
        <div className="w-full md:w-[54%] max-w-[660px] shrink-0">
          <Pyramid3D activeTier={activeTier} onHoverTier={setActiveTier} />
        </div>

        <TierList tiers={learning.tiers} activeTier={activeTier} onActiveTierChange={setActiveTier} />
      </div>
    </section>
  );
}
