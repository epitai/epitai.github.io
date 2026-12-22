/**
 * Textes de la section « Apprentissage ».
 * Les niveaux sont listés du BAS vers le HAUT de la pyramide (01 → 03).
 * Il y a exactement 3 niveaux, un par étage de la pyramide 3D.
 * Couleurs des niveaux : src/sections/learning/tierTheme.ts
 */

export interface LearningTier {
  number: string;
  title: string;
  description: string;
  /** Thèmes affichés sous la description, séparés par « · ». */
  topics: string[];
}

export interface LearningContent {
  title: string;
  subtitle: string;
  tiers: LearningTier[];
}

export const learning: LearningContent = {
  title: 'Apprentissage',
  subtitle:
    "L'association propose à ses membres un parcours d'apprentissage progressif en Python, structuré en trois étapes",

  tiers: [
    {
      number: '01',
      title: 'Fondements',
      description:
        'Implémenter des algorithmes mathématiques from scratch pour en comprendre le fonctionnement.',
      topics: ['Linear Algebra', 'Probability & Stats', 'Calculus'],
    },
    {
      number: '02',
      title: 'Intelligence Artificielle',
      description:
        "Découvrir les algorithmes classiques du Machine Learning à travers des projets, puis s'initier au Deep Learning.",
      topics: ['Linear Regression', 'Classification', 'Neural Networks'],
    },
    {
      number: '03',
      title: 'Projets avancés',
      description:
        'Mettre ses acquis en pratique sur des projets concrets et plus avancés, seul ou en équipe, pour constituer son portfolio.',
      topics: ['Your choice'],
    },
  ],
};
