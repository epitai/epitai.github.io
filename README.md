# EPITAI

Site web de l'association d'intelligence artificielle de l'EPITA.
React 19 · TypeScript · Vite · Tailwind CSS v4 · Three.js

## Lancer en local

```bash
npm install
npm run dev      # http://localhost:3000
npm run lint     # vérification TypeScript
npm run build    # build de production dans dist/
```

## Architecture

```
src/
├── main.tsx              Point d'entrée (ne pas toucher)
├── App.tsx               Ordre des sections dans la page
│
├── content/              ✏️  TOUS LES TEXTES DU SITE (aucun code d'affichage)
│   ├── site.ts             nom, logos, mentions de bas de page
│   ├── navigation.ts       liens du menu + ancres des sections
│   ├── hero.ts             accroche de l'accueil
│   ├── association.ts      3 piliers + FAQ
│   ├── learning.ts         3 niveaux d'apprentissage
│   └── contact.ts          carte de contact
│
├── sections/             🧱 UN DOSSIER PAR ZONE DE LA PAGE (de haut en bas)
│   ├── header/             barre de navigation fixe
│   ├── hero/               écran d'accueil + fond vectoriel animé
│   ├── association/        piliers (PillarGrid) + FAQ (FaqAccordion)
│   ├── learning/           pyramide 3D + liste des niveaux + couleurs (tierTheme.ts)
│   └── footer/             marque, navigation, carte de contact
│
├── shared/               🔧 petits utilitaires génériques, sans texte
│   ├── SectionHeading.tsx  grand titre de section
│   ├── scrollToSection.ts  défilement doux vers une ancre
│   └── cx.ts               assemblage de classes CSS
│
└── styles/global.css     🎨 Tailwind, polices, couleurs de base
```

### Règles de dépendance

```mermaid
flowchart LR
  App --> sections
  sections --> content
  sections --> shared
```

- `content/` n'importe **rien** : ce sont uniquement des données.
- Une section n'importe **jamais** une autre section ; elle utilise seulement `content/` et `shared/`.
- Le CSS spécifique à une section vit dans son dossier (`hero.css`, `footer.css`).

## Où modifier quoi ?

| Je veux…                                         | Fichier                                         |
| ------------------------------------------------ | ----------------------------------------------- |
| Changer un texte, une question de FAQ, un niveau | `src/content/…` (le fichier du même nom)        |
| Changer l'email / LinkedIn                       | `src/content/contact.ts`                        |
| Ajouter / renommer un lien du menu               | `src/content/navigation.ts`                     |
| Changer un logo                                  | `public/assets/logos/` + `src/content/site.ts`  |
| Changer les couleurs des niveaux (liste + 3D)    | `src/sections/learning/tierTheme.ts`            |
| Changer la mise en page d'une section            | `src/sections/<section>/`                       |
| Réordonner / ajouter une section                 | `src/App.tsx`                                   |
| Changer la police ou les couleurs globales       | `src/styles/global.css`                         |
| Changer le titre de l'onglet / la description SEO | `index.html`                                   |
