/** Carte de contact affichée dans le footer. */

export interface ContactLink {
  label: string;
  /** Texte affiché à droite (adresse, URL lisible…). */
  value: string;
  href: string;
  /** 'email' → icône enveloppe ; 'external' → ouvre un nouvel onglet. */
  kind: 'email' | 'external';
}

export const contact = {
  heading: 'Contact',
  name: 'Clément JACOB',
  role: 'Étudiant à EPITA en A3 SUP · Rejoindre le projet ou poser une question',
  links: [
    {
      label: 'Email EPITA',
      value: 'clement.jacob@epita.fr',
      href: 'mailto:clement.jacob@epita.fr',
      kind: 'email',
    },
    {
      label: 'LinkedIn',
      value: 'linkedin.com/in/clement-jacob-en',
      href: 'https://www.linkedin.com/in/clement-jacob-en/',
      kind: 'external',
    },
  ] satisfies ContactLink[],
};
