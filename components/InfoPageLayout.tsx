import Link from "next/link";

type SectionItem = {
  heading: string;
  body: string;
};

type InfoPageLayoutProps = {
  title: string;
  subtitle: string;
  sections: SectionItem[];
};

export default function InfoPageLayout({
  title,
  subtitle,
  sections,
}: InfoPageLayoutProps) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-10 border-b border-[#EAE6E1] pb-6">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C58F99]">
          Beautys Morocco • Salé
        </span>
        <h1 className="mt-2 text-2xl font-light text-[#1F1F1F] sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-sm text-[#6B655F]">{subtitle}</p>
      </div>

      <div className="space-y-6">
        {sections.map((section) => (
          <section
            key={section.heading}
            className="space-y-2 rounded-2xl border border-[#EAE6E1] bg-[#FAF8F6] p-6"
          >
            <h2 className="text-base font-medium text-[#1F1F1F]">
              {section.heading}
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-[#5A544E]">
              {section.body}
            </p>
          </section>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#EAE6E1] pt-6 text-xs text-[#6B655F]">
        <Link href="/" className="underline hover:text-[#1F1F1F]">
          ← Retour à l’accueil
        </Link>
        <a
          href="https://wa.me/212695338801"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-full bg-[#1F1F1F] px-4 py-2 text-white transition hover:bg-[#383838]"
        >
          Besoin d’aide ? WhatsApp
        </a>
      </div>
    </div>
  );
}
