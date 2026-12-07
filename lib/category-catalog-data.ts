import { cacheLife } from "next/cache";
import type { Product } from "@/components/ProductCard";
import { getCatalogBrands } from "@/lib/brands";
import { supabase } from "@/lib/supabase";

const productPageSize = 1000;

export async function getCategoryCatalogData(limit?: number): Promise<{
  products: Product[];
  brands: { id: string; name: string; slug: string }[];
  error: string | null;
}> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

  const brandsPromise = getCatalogBrands();
  const products: Product[] = [];
  let productError: string | null = null;

  for (let from = 0; ; from += productPageSize) {
    const query = supabase
      .from("products")
      .select("*")
      .order("id", { ascending: false });
    const { data, error } =
      limit === undefined
        ? await query
            .range(from, from + productPageSize - 1)
            .returns<Product[]>()
        : await query.limit(limit).returns<Product[]>();

    if (error) {
      productError = error.message;
      break;
    }

    const page = data ?? [];
    products.push(...page);
    if (limit !== undefined || page.length < productPageSize) break;
  }

  const brandResult = await brandsPromise;
  const errors = [
    productError
      ? `Could not load catalog products: ${productError}`
      : null,
    brandResult.error
      ? `Could not load catalog brands: ${brandResult.error}`
      : null,
  ].filter((message): message is string => message !== null);

  return {
    products,
    brands: brandResult.brands,
    error: errors.length > 0 ? errors.join(" ") : null,
  };
}

export function normalizeCatalogText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
