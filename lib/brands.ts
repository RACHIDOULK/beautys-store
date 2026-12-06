import { cacheLife } from "next/cache";
import { getBrandOptions } from "@/lib/brand-utils";
import { supabase } from "@/lib/supabase";

export async function getCatalogBrands() {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

  const { data, error } = await supabase
    .from("products")
    .select("brand")
    .not("brand", "is", null)
    .order("brand", { ascending: true })
    .limit(1000)
    .returns<{ brand: string | null }[]>();

  if (error) {
    return { brands: [], error: error.message };
  }

  return {
    brands: getBrandOptions(
      (data ?? []).flatMap((product) =>
        typeof product.brand === "string" ? [product.brand] : [],
      ),
    ),
    error: null,
  };
}
