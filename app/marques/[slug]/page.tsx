import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import CategoryCatalogClient from "@/components/CategoryCatalogClient";
import type { Product } from "@/components/ProductCard";
import { getCatalogBrands } from "@/lib/brands";
import { supabase } from "@/lib/supabase";

async function getBrandProducts(brandName: string) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("brand", brandName)
    .order("id", { ascending: false })
    .returns<Product[]>();

  return { products: data ?? [], error: error?.message ?? null };
}

export const instant = false;

export default async function BrandDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, brandResult] = await Promise.all([
    params,
    getCatalogBrands(),
  ]);

  if (brandResult.error) {
    console.error("Could not load catalog brands:", brandResult.error);
    throw new Error("Impossible de charger les marques.");
  }

  const brand = brandResult.brands.find((item) => item.slug === slug);
  if (!brand) {
    notFound();
  }

  const { products, error } = await getBrandProducts(brand.name);
  if (error) {
    console.error(`Could not load products for brand "${brand.name}":`, error);
  }

  return (
    <CategoryCatalogClient
      title={brand.name}
      subtitle={`Découvrez toute la gamme authentique ${brand.name} disponible au Maroc.`}
      initialProducts={products}
      brands={brandResult.brands}
      defaultBrandSlug={brand.slug}
      loadError={error}
    />
  );
}
