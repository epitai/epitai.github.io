/** Textes de la section « L'Association » : les 3 piliers + la FAQ. */

import { SECTION_IDS, type SectionId } from './navigation';

export interface PillarLink {
  label: string;
  target: SectionId;
}

export interface Pillar {
  number: string;
  title: string;
  body: string;
  /** Lien discret affiché en bas de la colonne (optionnel). */
  link?: PillarLink;
  /** Petite note discrète affichée en bas de la colonne (optionnelle). */
  footnote?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface AssociationOverview {
  title: string;
  paragraphs: string[];
}

export interface AssociationContent {
  title: string;
  pillars: Pillar[];
  overview: AssociationOverview;
  faqTitle: string;
  faq: FaqItem[];
}

export const association: AssociationContent = {
  title: "L'Association",

  pillars: [
    {
      number: '01',
      title: 'Vision',
      body: "EPITAI est dédiée à l'intelligence artificielle, ouverte à toutes les promotions de l'EPITA dès la première année, pour les étudiants qui veulent aller plus loin par passion. Son objectif est de fédérer des étudiants motivés, renforcer ses compétences techniques et bâtir un portfolio de projets concrets pour les futurs stages et emplois.",
    },
    {
      number: '02',
      title: 'Parcours',
      body: "L'association propose un parcours commun pensé pour avancer progressivement par la pratique et réaliser des projets concrets, seuls ou en équipe. Chacun évolue à son rythme, sans obligation de suivre le parcours ni de mener des projets.",
      link: {
        label: 'Voir le parcours proposé',
        target: SECTION_IDS.learning,
      },
    },
    {
      number: '03',
      title: 'Collectif',
      body: "Le fonctionnement repose sur le travail de groupe et l'apprentissage par les pairs : progresser ensemble, partager ses méthodes et s'entraider. Les échanges et la veille technique se déroulent principalement sur Discord, où une activité minimale est attendue pour faire vivre l'entraide.",
      footnote: "Une inactivité totale peut mener à un retrait de l'association.",
    },
  ],

  overview: {
    title: "Que fait-on dans l'association ?",
    paragraphs: [
      "Chez EPITAI, on découvre et on pratique l'intelligence artificielle concrètement, ensemble et à son rythme. Au quotidien, les membres codent, expérimentent et développent des projets, seuls ou en équipe. Pour avancer, ils peuvent s'appuyer sur le parcours commun proposé par l'association, qui va des bases mathématiques implémentées from scratch jusqu'aux algorithmes de Machine Learning, au Deep Learning et aux projets avancés.",
      "La vie de l'association repose avant tout sur la dynamique collective, l'apprentissage par les pairs et le tutorat entre élèves : les membres plus avancés ou déjà à l'aise sur un sujet accompagnent les autres, expliquent les notions clés et aident à surmonter les blocages techniques, dans un cadre d'entraide et sans cours magistral.",
      "Sur Discord, chacun partage sa veille technique, ses ressources, ses avancées et ses questions afin de progresser à plusieurs. Des regroupements occasionnels en salle machine permettent également de se retrouver pour travailler côte à côte, comparer des approches, débugger un code ou simplement discuter des évolutions du domaine.",
      "Chacun reste libre de son implication, sans obligation de suivre le parcours ni de mener un projet, avec un objectif commun : pratiquer réellement, s'entraider entre promotions et se construire progressivement un portfolio technique solide.",
    ],
  },

  faqTitle: 'FAQ',

  faq: [
    {
      id: 'faq-prerequis',
      question: "Faut-il déjà connaître l'IA pour rejoindre EPITAI ?",
      answer:
        "Non. L'association est ouverte à toutes les promotions de l'EPITA, dès la première année et sans attendre la spécialisation. Aucun prérequis en IA n'est demandé : un parcours commun est simplement proposé pour découvrir le domaine progressivement à partir des bases.",
    },
    {
      id: 'faq-parcours',
      question: 'Faut-il obligatoirement suivre le parcours commun ou réaliser un projet ?',
      answer:
        "Non, le parcours commun est uniquement proposé, comme un repère pour ceux qui le souhaitent. Il n'y a aucune obligation de le suivre ni de réaliser un projet : chacun reste libre d'avancer à son rythme. Une activité minimale sur Discord est toutefois attendue afin de faire vivre les échanges et l'entraide ; une inactivité totale peut entraîner un retrait de l'association.",
    },
  ],
};
