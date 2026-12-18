import Link from "next/link";
import { Banknote, MessageCircle, ShieldCheck, Truck } from "lucide-react";
import Logo from "@/components/Logo";

const contactEmail = "contact@beautys.ma";
const contactPhone = "+212695338801";
const whatsappUrl = `https://wa.me/${contactPhone.slice(1)}`;

const supportLinks = [
  { label: "FAQ", href: "/faq" },
  { label: "Moyens de paiement", href: "/paiement" },
  { label: "Conditions de livraison", href: "/livraison" },
  { label: "Retourner un produit", href: "/retours" },
];

const aboutLinks = [
  { label: "Qui sommes-nous ?", href: "/a-propos" },
  { label: "Nos engagements", href: "/engagements" },
];

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-[#292929] bg-black text-white">
      <section className="border-t border-zinc-200 bg-zinc-50/70 py-8">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-6 px-4 text-center text-xs sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="flex flex-col items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F8E7EE] text-[#9D2E6B]">
              <Truck size={20} strokeWidth={1.75} />
            </div>
            <p className="font-bold text-zinc-900">Livraison 24h-48h</p>
            <p className="text-[11px] text-zinc-500">Partout au Maroc</p>
          </div>

          <div className="flex flex-col items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F8E7EE] text-[#9D2E6B]">
              <Banknote size={20} strokeWidth={1.75} />
            </div>
            <p className="font-bold text-zinc-900">Paiement à la livraison</p>
            <p className="text-[11px] text-zinc-500">
              Payez en espèces à réception
            </p>
          </div>

          <div className="flex flex-col items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F8E7EE] text-[#9D2E6B]">
              <ShieldCheck size={20} strokeWidth={1.75} />
            </div>
            <p className="font-bold text-zinc-900">100% Authentique</p>
            <p className="text-[11px] text-zinc-500">
              Marques officielles garanties
            </p>
          </div>

          <div className="flex flex-col items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F8E7EE] text-[#9D2E6B]">
              <MessageCircle size={20} strokeWidth={1.75} />
            </div>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-zinc-900 transition hover:text-[#9D2E6B]"
            >
              Support WhatsApp
            </a>
            <p className="text-[11px] text-zinc-500">Conseils &amp; suivi 7j/7</p>
          </div>
        </div>
      </section>

      <div className="grid w-full grid-cols-1 gap-8 px-4 py-12 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <Logo size="sm" tone="light" />
          <p className="mt-3 text-xs leading-relaxed text-[#B8B8B8]">
            Votre destination skincare et beauté au Maroc. Sélection rigoureuse
            des meilleures marques internationales.
          </p>
        </div>

        <nav aria-label="Aide et service">
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-white">
            Aide &amp; Service
          </h2>
          <ul className="space-y-2.5 text-xs text-[#D1D1D1]">
            {supportLinks.map(({ label, href }) => (
              <li key={label}>
                <Link href={href} className="transition hover:text-white">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="À propos et compte">
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-white">
            À propos
          </h2>
          <ul className="space-y-2.5 text-xs text-[#D1D1D1]">
            {aboutLinks.map(({ label, href }) => (
              <li key={label}>
                <Link href={href} className="transition hover:text-white">
                  {label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/account"
                className="transition hover:text-white"
              >
                Mon compte et mes commandes
              </Link>
            </li>
            <li>
              <Link href="/panier" className="transition hover:text-white">
                Mon panier
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-white">
            Contact
          </h2>
          <ul className="space-y-2.5 text-xs text-[#D1D1D1]">
            <li>
              <a
                href={`mailto:${contactEmail}`}
                className="transition hover:text-white"
              >
                {contactEmail}
              </a>
            </li>
            <li>
              <a
                href={`tel:${contactPhone}`}
                className="transition hover:text-white"
              >
                +212 6 95 33 88 01
              </a>
            </li>
            <li>Salé, Maroc</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#292929] px-4 py-5 text-center text-xs text-[#A3A3A3] sm:px-6 lg:px-8">
        <div className="flex w-full flex-col items-center gap-2 sm:flex-row sm:justify-between">
          <p>© 2026 Beautys Morocco. Tous droits réservés.</p>
          <nav aria-label="Informations légales" className="flex gap-4">
            <a
              href={`mailto:${contactEmail}?subject=Conditions%20g%C3%A9n%C3%A9rales%20de%20vente`}
              className="transition hover:text-white"
            >
              Conditions de vente
            </a>
            <a
              href={`mailto:${contactEmail}?subject=Politique%20de%20confidentialit%C3%A9`}
              className="transition hover:text-white"
            >
              Confidentialité
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
