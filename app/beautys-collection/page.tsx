import type { Metadata } from "next";
import CategoryCatalogClient from "@/components/CategoryCatalogClient";
import { getCategoryCatalogData, normalizeCatalogText } from "@/lib/category-catalog-data";

export const metadata: Metadata = {
  title: "Beautys Collection — Sélection Signature | Beautys.ma",
  description:
    "Découvrez Beautys Collection : une sélection soignée de soins et essentiels beauté disponibles partout au Maroc.",
  alternates: {
    canonical: "https://beautys.ma/beautys-collection",
  },
};

export const instant = false;

export default async function BeautysCollectionPage() {
  const { products, brands, error } = await getCategoryCatalogData();
  if (error) {
    console.error("Could not load Beautys Collection:", error);
  }

  const collectionProducts = products.filter((product) =>
    normalizeCatalogText(`${product.brand} ${product.name}`).includes("beautys"),
  );
  const displayedProducts =
    collectionProducts.length > 0 ? collectionProducts : products;

  return (
    <CategoryCatalogClient
      title="Beautys Collection"
      subtitle="Notre sélection signature d’essentiels beauté et soins au Maroc."
      initialProducts={displayedProducts}
      brands={brands}
      loadError={error}
    />
  );
}
