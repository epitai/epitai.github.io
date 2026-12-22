import { ArrowUpRight, Mail } from 'lucide-react';
import { contact } from '../../content/contact';
import { SECTION_IDS } from '../../content/navigation';

/** Colonne droite du footer : carte encadrée avec le contact (ancre #contact). */
export function ContactCard() {
  return (
    <div className="pt-10 md:pt-0 md:pb-4 md:pl-12 lg:pl-16 flex flex-col justify-center">
      <div
        id={SECTION_IDS.contact}
        className="scroll-mt-20 rounded-sm border border-[#f4f4f2]/18 bg-[#f4f4f2]/[0.03] p-6 sm:p-7 flex flex-col gap-5"
      >
        <div className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-[0.18em] text-[#f4f4f2]/65 font-medium">
            {contact.heading}
          </span>
          <p className="font-display font-normal text-xl sm:text-[1.4rem] tracking-[0.03em] text-[#f4f4f2]">
            {contact.name}
          </p>
          <p className="text-[13.5px] text-[#f4f4f2]/65 tracking-[0.02em]">{contact.role}</p>
        </div>

        <div className="w-full border-t border-[#f4f4f2]/15 divide-y divide-[#f4f4f2]/15 border-b border-b-[#f4f4f2]/15">
          {contact.links.map((link) => {
            const isExternal = link.kind === 'external';
            const Icon = isExternal ? ArrowUpRight : Mail;

            return (
              <a
                key={link.href}
                href={link.href}
                {...(isExternal && { target: '_blank', rel: 'noopener noreferrer' })}
                className="group py-3.5 px-2 -mx-2 rounded-sm flex items-center justify-between gap-4 text-[13.5px] hover:bg-[#f4f4f2]/[0.04] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#f4f4f2]/60"
              >
                <span className="text-[#f4f4f2]/65 whitespace-nowrap group-hover:text-[#f4f4f2]/90 transition-colors">
                  {link.label}
                </span>
                <span className="inline-flex items-center gap-2 text-[#f4f4f2] transition-colors truncate">
                  <span className="truncate">{link.value}</span>
                  <Icon
                    aria-hidden="true"
                    strokeWidth={1.5}
                    className={
                      isExternal
                        ? 'w-4 h-4 shrink-0 text-[#f4f4f2]/65 group-hover:text-[#f4f4f2] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform'
                        : 'w-4 h-4 shrink-0 text-[#f4f4f2]/65 group-hover:text-[#f4f4f2] transition-colors'
                    }
                  />
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
}
