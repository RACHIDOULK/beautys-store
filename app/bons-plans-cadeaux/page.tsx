import type { Metadata } from "next";
import CategoryCatalogClient from "@/components/CategoryCatalogClient";
import type { Product } from "@/components/ProductCard";
import { getCategoryCatalogData } from "@/lib/category-catalog-data";

export const metadata: Metadata = {
  title: "Bons plans & Cadeaux Beauté au Maroc | Beautys.ma",
  description:
    "Profitez de nos bons plans et idées cadeaux beauté au Maroc avec paiement à la livraison sur Beautys.ma.",
  alternates: {
    canonical: "https://beautys.ma/bons-plans-cadeaux",
  },
};

export const instant = false;

function isDiscountedProduct(product: Product) {
  return (
    product.old_price !== null &&
    Number.isFinite(product.old_price) &&
    Number.isFinite(product.price) &&
    product.old_price > product.price
  );
}

export default async function BonsPlansCadeauxPage() {
  const { products, brands, error } = await getCategoryCatalogData();
  if (error) {
    console.error("Could not load deals and gifts:", error);
  }

  const dealsAndGifts = products.filter(isDiscountedProduct);
  const displayedProducts = dealsAndGifts.length > 0 ? dealsAndGifts : products;

  return (
    <CategoryCatalogClient
      title="Bons plans & Cadeaux"
      subtitle="Offres avantageuses et idées cadeaux prêtes à offrir avec livraison au Maroc."
      initialProducts={displayedProducts}
      brands={brands}
      loadError={error}
    />
  );
}
