/**
 * Couleurs des 3 niveaux d'apprentissage (index 0 = bas de la pyramide = niveau 01).
 * Utilisé à la fois par la liste à droite (TierList) et par la pyramide 3D (Pyramid3D),
 * pour que les deux restent toujours assorties.
 */
export interface TierTheme {
  /** Classes Tailwind de la liste à droite. */
  labelClass: string;
  dotClass: string;
  lineActiveClass: string;
  /** Couleurs de l'étage correspondant dans la pyramide 3D (hex Three.js). */
  pyramidBase: number;
  pyramidHover: number;
  pyramidCapHover: number;
}

export const TIER_THEMES: TierTheme[] = [
  // 01 · rouge cramoisi (bas)
  {
    labelClass: 'text-[#e06c75]',
    dotClass: 'bg-[#d65a63]',
    lineActiveClass: 'bg-[#eb7e86]',
    pyramidBase: 0x9e2a2f,
    pyramidHover: 0xd9434a,
    pyramidCapHover: 0x6b4144,
  },
  // 02 · bleu cobalt (milieu)
  {
    labelClass: 'text-[#68a6f0]',
    dotClass: 'bg-[#4f93e6]',
    lineActiveClass: 'bg-[#82b8f7]',
    pyramidBase: 0x265c9e,
    pyramidHover: 0x3f88de,
    pyramidCapHover: 0x415670,
  },
  // 03 · vert émeraude (sommet)
  {
    labelClass: 'text-[#66c289]',
    dotClass: 'bg-[#4eb074]',
    lineActiveClass: 'bg-[#7fd49f]',
    pyramidBase: 0x2a7a4c,
    pyramidHover: 0x44b071,
    pyramidCapHover: 0x3f634d,
  },
];
