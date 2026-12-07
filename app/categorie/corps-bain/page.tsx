import type { Metadata } from "next";
import CategoryCatalogClient from "@/components/CategoryCatalogClient";
import { getCategoryCatalogData, normalizeCatalogText } from "@/lib/category-catalog-data";

export const metadata: Metadata = {
  title: "Corps & Bain — Soins Corps Authentiques au Maroc | Beautys.ma",
  description:
    "Soins hydratants, gels douche et rituels corps & bain 100% authentiques livrés partout au Maroc sur Beautys.ma.",
  alternates: {
    canonical: "https://beautys.ma/categorie/corps-bain",
  },
};

export const instant = false;

export default async function CorpsBainCategoryPage() {
  const { products, brands, error } = await getCategoryCatalogData();
  if (error) {
    console.error("Could not load the body and bath category:", error);
  }

  const bodyAndBathProducts = products.filter((product) => {
    const category = normalizeCatalogText(product.category ?? "");
    return category.includes("corps") || category.includes("bain");
  });

  return (
    <CategoryCatalogClient
      title="Corps & Bain"
      subtitle="Soins nourrissants et rituels de bain pour une peau douce et apaisée."
      initialProducts={bodyAndBathProducts}
      brands={brands}
      loadError={error}
    />
  );
}
