import { notFound } from "next/navigation";
import AdminPageShell from "@/components/AdminPageShell";

export const instant = false;

type SectionContent = {
  title: string;
  subtitle: string;
};

const sectionContent: Record<string, SectionContent> = {
  categories: {
    title: "Categories",
    subtitle: "Organisation du catalogue de produits.",
  },
  inventory: {
    title: "Inventory",
    subtitle: "Consultation et suivi des niveaux de stock.",
  },
  customers: {
    title: "Customers",
    subtitle: "Gestion des informations clients.",
  },
  reviews: {
    title: "Reviews",
    subtitle: "Consultation des avis clients.",
  },
  discounts: {
    title: "Discounts",
    subtitle: "Gestion des offres et remises.",
  },
  payments: {
    title: "Payments",
    subtitle: "Suivi des paiements de commandes.",
  },
  analytics: {
    title: "Analytics",
    subtitle: "Indicateurs et rapports de la boutique.",
  },
  returns: {
    title: "Returns",
    subtitle: "Gestion des demandes de retour.",
  },
  "abandoned-carts": {
    title: "Abandoned Carts",
    subtitle: "Suivi des paniers non finalisés.",
  },
  "gift-cards": {
    title: "Gift Cards",
    subtitle: "Gestion des cartes cadeaux.",
  },
  campaigns: {
    title: "Campaigns",
    subtitle: "Gestion des campagnes marketing.",
  },
  coupons: {
    title: "Coupons",
    subtitle: "Gestion des codes promotionnels.",
  },
  "email-marketing": {
    title: "Email Marketing",
    subtitle: "Gestion des communications par e-mail.",
  },
};

export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const content = Object.hasOwn(sectionContent, section)
    ? sectionContent[section]
    : undefined;

  if (!content) notFound();

  return (
    <AdminPageShell title={content.title} subtitle={content.subtitle}>
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <p className="text-sm text-slate-600">
          This section is ready for its administration features.
        </p>
      </section>
    </AdminPageShell>
  );
}
