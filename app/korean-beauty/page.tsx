import type { Metadata } from "next";
import CategoryCatalogClient from "@/components/CategoryCatalogClient";
import { getCategoryCatalogData, normalizeCatalogText } from "@/lib/category-catalog-data";

export const metadata: Metadata = {
  title: "Korean Beauty (K-Beauty) au Maroc | Beautys.ma",
  description:
    "Explorez nos soins K-Beauty authentiques au Maroc : hydratation ciblée, barrière cutanée et éclat avec paiement à la livraison.",
  alternates: {
    canonical: "https://beautys.ma/korean-beauty",
  },
};

export const instant = false;

export default async function KoreanBeautyPage() {
  const { products, brands, error } = await getCategoryCatalogData();
  if (error) {
    console.error("Could not load Korean Beauty products:", error);
  }

  const koreanBeautyProducts = products.filter((product) => {
    const text = normalizeCatalogText(`${product.brand} ${product.name}`);
    const compactText = text.replace(/[^a-z0-9]/g, "");
    return (
      text.includes("korean") ||
      text.includes("k-beauty") ||
      compactText.includes("kbeauty")
    );
  });

  return (
    <CategoryCatalogClient
      title="Korean Beauty"
      subtitle="Formules inspirées des routines K-Beauty pour hydrater, apaiser et illuminer la peau."
      initialProducts={koreanBeautyProducts}
      brands={brands}
      loadError={error}
    />
  );
}
