/**
 * Ancres des sections et liens de navigation (header + footer).
 * Pour ajouter un lien : ajouter une entrée dans NAV_LINKS.
 */
export const SECTION_IDS = {
  hero: 'hero',
  association: 'association',
  faq: 'faq',
  learning: 'apprentissage',
  contact: 'contact',
} as const;

export type SectionId = (typeof SECTION_IDS)[keyof typeof SECTION_IDS];

export interface NavLink {
  label: string;
  target: SectionId;
}

export const NAV_LINKS: NavLink[] = [
  { label: 'Accueil', target: SECTION_IDS.hero },
  { label: "L'Association", target: SECTION_IDS.association },
  { label: 'Apprentissage', target: SECTION_IDS.learning },
  { label: 'FAQ', target: SECTION_IDS.faq },
  { label: 'Contact', target: SECTION_IDS.contact },
];
