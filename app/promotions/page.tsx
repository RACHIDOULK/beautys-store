import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import CategoryCatalogClient from "@/components/CategoryCatalogClient";
import type { Product } from "@/components/ProductCard";
import { getCatalogBrands } from "@/lib/brands";
import { supabase } from "@/lib/supabase";

const productPageSize = 1000;

export const metadata: Metadata = {
  title: "Promotions & Offres Beauté au Maroc | Beautys.ma",
  description:
    "Profitez de nos promotions sur une sélection de soins authentiques avec paiement à la livraison partout au Maroc.",
  alternates: {
    canonical: "https://beautys.ma/promotions",
  },
};

function isDiscountedProduct(product: Product): boolean {
  const price = Number(product.price);
  const oldPrice = Number(product.old_price);
  return (
    product.old_price !== null &&
    Number.isFinite(price) &&
    Number.isFinite(oldPrice) &&
    oldPrice > price
  );
}

async function getPromotions(): Promise<{
  products: Product[];
  brands: { id: string; name: string; slug: string }[];
  error: string | null;
}> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

  const brandPromise = getCatalogBrands();
  const products: Product[] = [];
  let productError: string | null = null;

  for (let from = 0; ; from += productPageSize) {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .not("old_price", "is", null)
      .order("id", { ascending: false })
      .range(from, from + productPageSize - 1)
      .returns<Product[]>();

    if (error) {
      productError = error.message;
      break;
    }

    const page = data ?? [];
    products.push(...page.filter(isDiscountedProduct));
    if (page.length < productPageSize) break;
  }

  const brandResult = await brandPromise;
  if (productError) {
    console.error("Could not load promotion products:", productError);
    return {
      products: [],
      brands: brandResult.brands,
      error: `Could not load promotion products: ${productError}`,
    };
  }
  if (brandResult.error) {
    console.error("Could not load catalog brands:", brandResult.error);
  }

  return {
    products,
    brands: brandResult.brands,
    error: brandResult.error,
  };
}

export const instant = false;

export default async function PromotionsPage() {
  const { products, brands, error } = await getPromotions();

  if (error) {
    console.error("Could not load the promotions page:", error);
  }

  return (
    <CategoryCatalogClient
      title="Promotions"
      subtitle="Une sélection de soins à prix réduit, toujours 100% authentiques."
      initialProducts={products}
      brands={brands}
      loadError={error}
    />
  );
}
