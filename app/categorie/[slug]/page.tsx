import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import CategoryCatalogClient from "@/components/CategoryCatalogClient";
import type { Product } from "@/components/ProductCard";
import { getBrandOptions } from "@/lib/brand-utils";
import { getProductCategoryValues } from "@/lib/product-categories";
import { supabase } from "@/lib/supabase";

type CategoryName = "Soin" | "Maquillage" | "Cheveux" | "Parfums";

const categories: Record<string, { name: string; value: CategoryName }> = {
  soin: { name: "Soin Visage", value: "Soin" },
  "soin-visage": { name: "Soin Visage", value: "Soin" },
  maquillage: { name: "Maquillage", value: "Maquillage" },
  cheveux: { name: "Cheveux", value: "Cheveux" },
  parfums: { name: "Parfums", value: "Parfums" },
};

async function getCategoryProducts(
  category: CategoryName,
): Promise<{
  products: Product[];
  brands: { id: string; name: string; slug: string }[];
  error: string | null;
}> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .in("category", getProductCategoryValues(category))
    .order("id", { ascending: false })
    .returns<Product[]>();

  if (error) {
    return { products: [], brands: [], error: error.message };
  }

  const products = data ?? [];
  const brands = getBrandOptions(products.map((product) => product.brand));

  return { products, brands, error: null };
}

export const instant = false;

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ brand?: string; concern?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const category = categories[slug];

  if (!category) {
    notFound();
  }

  const { products, brands, error } = await getCategoryProducts(category.value);
  if (error) {
    console.error(`Could not load products for "${category.name}":`, error);
  }

  const requestedBrand =
    typeof query.brand === "string" &&
    brands.some((brand) => brand.slug === query.brand)
      ? query.brand
      : "all";
  const requestedConcern =
    query.concern === "acne" ||
    query.concern === "dryness" ||
    query.concern === "spots" ||
    query.concern === "anti-aging"
      ? query.concern
      : "all";

  return (
    <CategoryCatalogClient
      title={category.name}
      subtitle="Sélection authentique disponible avec paiement à la livraison au Maroc."
      initialProducts={products}
      brands={brands}
      defaultBrandSlug={requestedBrand}
      defaultConcern={requestedConcern}
      loadError={error}
    />
  );
}
