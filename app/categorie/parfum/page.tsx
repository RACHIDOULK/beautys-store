import type { Metadata } from "next";
import CategoryCatalogClient from "@/components/CategoryCatalogClient";
import { getCategoryCatalogData, normalizeCatalogText } from "@/lib/category-catalog-data";

export const metadata: Metadata = {
  title: "Parfum — Fragrances Authentiques au Maroc | Beautys.ma",
  description:
    "Découvrez notre sélection de parfums authentiques au Maroc avec livraison rapide 24h-48h et paiement à la livraison sur Beautys.ma.",
  alternates: {
    canonical: "https://beautys.ma/categorie/parfum",
  },
};

export const instant = false;

export default async function ParfumCategoryPage() {
  const { products, brands, error } = await getCategoryCatalogData();
  if (error) {
    console.error("Could not load the perfume category:", error);
  }

  const perfumeProducts = products.filter((product) =>
    normalizeCatalogText(product.category ?? "").includes("parfum"),
  );

  return (
    <CategoryCatalogClient
      title="Parfum"
      subtitle="Fragrances élégantes et authentiques disponibles avec paiement à la livraison au Maroc."
      initialProducts={perfumeProducts}
      brands={brands}
      loadError={error}
    />
  );
}
