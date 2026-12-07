import type { Metadata } from "next";
import CategoryCatalogClient from "@/components/CategoryCatalogClient";
import { getCategoryCatalogData } from "@/lib/category-catalog-data";

export const metadata: Metadata = {
  title: "Nouveautés & Tendances Beauté au Maroc | Beautys.ma",
  description:
    "Les dernières nouveautés et tendances skincare & beauté au Maroc avec livraison rapide et paiement à la livraison.",
  alternates: {
    canonical: "https://beautys.ma/nouveautes-tendances",
  },
};

export const instant = false;

export default async function NouveautesTendancesPage() {
  const { products, brands, error } = await getCategoryCatalogData(24);
  if (error) {
    console.error("Could not load new arrivals and trends:", error);
  }

  return (
    <CategoryCatalogClient
      title="Nouveautés & Tendances"
      subtitle="Les arrivages récents et soins tendance sélectionnés pour votre routine."
      initialProducts={products}
      brands={brands}
      loadError={error}
    />
  );
}
