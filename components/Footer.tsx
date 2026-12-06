import Link from "next/link";

const contactEmail = "contact@beautys.ma";
const contactPhone = "+212695338801";
const whatsappUrl = `https://wa.me/${contactPhone.slice(1)}`;

const supportLinks = [
  { label: "FAQ", subject: "Questions fréquentes" },
  { label: "Moyens de paiement", subject: "Moyens de paiement" },
  { label: "Conditions de livraison", subject: "Conditions de livraison" },
  { label: "Retourner un produit", subject: "Retourner un produit" },
];

const aboutLinks = [
  { label: "Qui sommes-nous ?", subject: "Beautys Morocco" },
  { label: "Nos engagements", subject: "Nos engagements" },
];

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-[#EAE6E1] bg-[#FAF8F6] text-[#4A4A4A]">
      <div className="border-b border-[#EAE6E1]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 text-center md:grid-cols-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-sm font-medium text-[#1F1F1F]">
              Livraison 24h-48h
            </p>
            <p className="mt-1 text-xs text-[#7A746E]">Partout au Maroc</p>
          </div>
          <div>
            <p className="text-sm font-medium text-[#1F1F1F]">
              Paiement à la livraison
            </p>
            <p className="mt-1 text-xs text-[#7A746E]">
              Payez en espèces à réception
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-[#1F1F1F]">
              100% Authentique
            </p>
            <p className="mt-1 text-xs text-[#7A746E]">
              Marques officielles garanties
            </p>
          </div>
          <div>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-[#1F1F1F] transition hover:text-[#C58F99]"
            >
              Support WhatsApp
            </a>
            <p className="mt-1 text-xs text-[#7A746E]">
              Conseils &amp; suivi 7j/7
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <Link
            href="/"
            className="text-xl font-light uppercase tracking-[0.2em] text-[#1F1F1F]"
          >
            BEAUTYS<span className="font-semibold text-[#C58F99]">.MA</span>
          </Link>
          <p className="mt-3 text-xs leading-relaxed text-[#7A746E]">
            Votre destination skincare et beauté au Maroc. Sélection rigoureuse
            des meilleures marques internationales.
          </p>
        </div>

        <nav aria-label="Aide et service">
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-[#1F1F1F]">
            Aide &amp; Service
          </h2>
          <ul className="space-y-2.5 text-xs text-[#6B655F]">
            {supportLinks.map(({ label, subject }) => (
              <li key={label}>
                <a
                  href={`mailto:${contactEmail}?subject=${encodeURIComponent(subject)}`}
                  className="transition hover:text-[#1F1F1F]"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="À propos et compte">
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-[#1F1F1F]">
            À propos
          </h2>
          <ul className="space-y-2.5 text-xs text-[#6B655F]">
            {aboutLinks.map(({ label, subject }) => (
              <li key={label}>
                <a
                  href={`mailto:${contactEmail}?subject=${encodeURIComponent(subject)}`}
                  className="transition hover:text-[#1F1F1F]"
                >
                  {label}
                </a>
              </li>
            ))}
            <li>
              <Link
                href="/account"
                className="transition hover:text-[#1F1F1F]"
              >
                Mon compte et mes commandes
              </Link>
            </li>
            <li>
              <Link href="/panier" className="transition hover:text-[#1F1F1F]">
                Mon panier
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-[#1F1F1F]">
            Contact
          </h2>
          <ul className="space-y-2.5 text-xs text-[#6B655F]">
            <li>
              <a
                href={`mailto:${contactEmail}`}
                className="transition hover:text-[#1F1F1F]"
              >
                {contactEmail}
              </a>
            </li>
            <li>
              <a
                href={`tel:${contactPhone}`}
                className="transition hover:text-[#1F1F1F]"
              >
                +212 6 95 33 88 01
              </a>
            </li>
            <li>Salé, Maroc</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#EAE6E1] px-4 py-5 text-center text-xs text-[#8C857E]">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-2 sm:flex-row sm:justify-between">
          <p>© 2026 Beautys Morocco. Tous droits réservés.</p>
          <nav aria-label="Informations légales" className="flex gap-4">
            <a
              href={`mailto:${contactEmail}?subject=Conditions%20g%C3%A9n%C3%A9rales%20de%20vente`}
              className="transition hover:text-[#1F1F1F]"
            >
              Conditions de vente
            </a>
            <a
              href={`mailto:${contactEmail}?subject=Politique%20de%20confidentialit%C3%A9`}
              className="transition hover:text-[#1F1F1F]"
            >
              Confidentialité
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
