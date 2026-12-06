import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import CategoryCatalogClient from "@/components/CategoryCatalogClient";
import type { Product } from "@/components/ProductCard";
import { getCatalogBrands } from "@/lib/brands";
import { supabase } from "@/lib/supabase";

export const metadata: Metadata = {
  title: "Nouveautés Skincare & Beauté au Maroc | Beautys.ma",
  description:
    "Découvrez les dernières nouveautés ISDIN, CeraVe, The Ordinary et La Roche-Posay 100% authentiques avec livraison rapide partout au Maroc.",
  alternates: {
    canonical: "https://beautys.ma/nouveautes",
  },
};

async function getNewArrivals(): Promise<{
  products: Product[];
  brands: { id: string; name: string; slug: string }[];
  error: string | null;
}> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

  const [{ data, error }, brandResult] = await Promise.all([
    supabase
      .from("products")
      .select("*")
      .order("id", { ascending: false })
      .limit(24)
      .returns<Product[]>(),
    getCatalogBrands(),
  ]);

  const errors = [
    error ? `Could not load new arrivals: ${error.message}` : null,
    brandResult.error
      ? `Could not load catalog brands: ${brandResult.error}`
      : null,
  ].filter((message): message is string => message !== null);

  return {
    products: error ? [] : data ?? [],
    brands: brandResult.brands,
    error: errors.length > 0 ? errors.join(" ") : null,
  };
}

export const instant = false;

export default async function NouveautesPage() {
  const { products, brands, error } = await getNewArrivals();

  if (error) {
    console.error("Could not load the new-arrivals page:", error);
  }

  return (
    <CategoryCatalogClient
      title="Nouveautés"
      subtitle="Les derniers arrivages de soins dermatologiques et cosmétiques 100% authentiques."
      initialProducts={products}
      brands={brands}
      loadError={error}
    />
  );
}
