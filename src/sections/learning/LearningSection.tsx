import { useEffect, useRef, useState } from 'react';
import { learning } from '../../content/learning';
import { SECTION_IDS } from '../../content/navigation';
import { SectionHeading } from '../../shared/SectionHeading';
import { Pyramid3D } from './Pyramid3D';
import { TierList } from './TierList';

/**
 * Section « Apprentissage » : pyramide 3D à gauche, liste des niveaux à droite.
 * Sur desktop : synchronisés au survol.
 * Sur mobile : un tap sur un étage le met en lumière, et redescendre réinitialise l'affichage.
 */
export function LearningSection() {
  const [hoveredTier, setHoveredTier] = useState<number | null>(null);
  const [selectedTier, setSelectedTier] = useState<number | null>(null);
  const selectionScrollYRef = useRef<number | null>(null);

  const activeTier = hoveredTier ?? selectedTier;

  const handleSelectTier = (tierIndex: number | null) => {
    setSelectedTier((prev) => {
      const next = tierIndex !== null && prev === tierIndex ? null : tierIndex;
      selectionScrollYRef.current = next !== null ? window.scrollY : null;
      return next;
    });
  };

  // Quand l'utilisateur redescend après avoir tapé un étage, tout revient à la normale
  useEffect(() => {
    if (selectedTier === null) return;

    const handleScroll = () => {
      const startY = selectionScrollYRef.current;
      if (startY === null) return;
      if (window.scrollY - startY > 50) {
        selectionScrollYRef.current = null;
        setSelectedTier(null);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [selectedTier]);

  return (
    <section
      id={SECTION_IDS.learning}
      className="w-full px-6 sm:px-10 md:px-16 pt-12 md:pt-16 pb-20 sm:pb-24 scroll-mt-16 flex flex-col items-center gap-6 sm:gap-8 border-t border-[#f4f4f2]/8"
    >
      <SectionHeading title={learning.title} subtitle={learning.subtitle} />

      <div className="w-full max-w-6xl flex flex-col md:flex-row items-center gap-8 md:gap-4">
        <div className="w-full md:w-[54%] max-w-[660px] shrink-0">
          <Pyramid3D
            activeTier={activeTier}
            onHoverTier={setHoveredTier}
            onSelectTier={handleSelectTier}
          />
        </div>

        <TierList tiers={learning.tiers} activeTier={activeTier} onActiveTierChange={setHoveredTier} />
      </div>
    </section>
  );
}
