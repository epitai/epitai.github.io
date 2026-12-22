import { useState } from 'react';
import { Plus } from 'lucide-react';
import { association } from '../../content/association';
import { SECTION_IDS } from '../../content/navigation';
import { SectionHeading } from '../../shared/SectionHeading';
import { cx } from '../../shared/cx';

/** Section « FAQ » : accordéon centré sous la section Apprentissage. */
export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(null);

  const toggle = (itemId: string) => {
    setOpenId((prev) => (prev === itemId ? null : itemId));
  };

  return (
    <section
      id={SECTION_IDS.faq}
      className="w-full px-6 sm:px-10 md:px-16 py-16 md:py-24 scroll-mt-16 flex flex-col items-center gap-10 md:gap-12 border-t border-[#f4f4f2]/8"
    >
      <SectionHeading title={association.faqTitle} />

      <div className="w-full max-w-4xl border-t border-[#f4f4f2]/12 divide-y divide-[#f4f4f2]/10 border-b border-b-[#f4f4f2]/10">
        {association.faq.map((item) => {
          const isOpen = openId === item.id;
          const panelId = `${item.id}-panel`;

          return (
            <div key={item.id}>
              <button
                type="button"
                onClick={() => toggle(item.id)}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="w-full py-5 sm:py-6 flex items-center justify-between gap-6 text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#f4f4f2]/50"
              >
                <span
                  className={cx(
                    'font-display font-normal text-[15px] sm:text-base tracking-[0.03em] leading-[1.35] transition-colors duration-200',
                    isOpen ? 'text-[#f4f4f2]' : 'text-[#f4f4f2]/82 group-hover:text-[#f4f4f2]',
                  )}
                >
                  {item.question}
                </span>

                <Plus
                  aria-hidden="true"
                  strokeWidth={1.5}
                  className={cx(
                    'w-4 h-4 shrink-0 text-[#f4f4f2]/55 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none group-hover:text-[#f4f4f2]',
                    isOpen ? 'rotate-45 text-[#f4f4f2]' : 'rotate-0',
                  )}
                />
              </button>

              <div
                id={panelId}
                role="region"
                className={cx(
                  'grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none',
                  isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                )}
              >
                <div className="overflow-hidden">
                  <p className="pb-6 pr-8 text-[13.5px] sm:text-[14px] leading-[1.68] tracking-[0.015em] text-[#f4f4f2]/68 max-w-[68ch]">
                    {item.answer}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
