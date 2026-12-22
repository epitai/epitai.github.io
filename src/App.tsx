import { AssociationSection } from './sections/association/AssociationSection';
import { FaqSection } from './sections/faq/FaqSection';
import { Footer } from './sections/footer/Footer';
import { Header } from './sections/header/Header';
import { HeroSection } from './sections/hero/HeroSection';
import { LearningSection } from './sections/learning/LearningSection';

/** Assemblage de la page : les sections apparaissent dans cet ordre. */
export default function App() {
  return (
    <div className="relative w-full bg-[#050506] text-[#f4f4f2]">
      <Header />
      <div className="viewport-grain" aria-hidden="true" />

      <HeroSection />

      <main className="relative z-10 w-full" aria-label="Contenu principal">
        <AssociationSection />
        <LearningSection />
        <FaqSection />
      </main>

      <Footer />
    </div>
  );
}
