interface SectionHeadingProps {
  title: string;
  subtitle?: string;
}

/** Grand titre centré d'une section, avec sous-titre optionnel. */
export function SectionHeading({ title, subtitle }: SectionHeadingProps) {
  return (
    <div className="flex flex-col items-center gap-2.5 text-center">
      <h2 className="font-display font-normal text-center text-[#f4f4f2] tracking-[0.06em] leading-[1.12] text-balance max-w-4xl text-[clamp(2rem,4.6vw,3.75rem)]">
        {title}
      </h2>
      {subtitle && (
        <p className="max-w-3xl text-balance text-[15.5px] sm:text-[17px] md:text-[18px] leading-[1.65] tracking-[0.015em] text-[#f4f4f2]/82">
          {subtitle}
        </p>
      )}
    </div>
  );
}
