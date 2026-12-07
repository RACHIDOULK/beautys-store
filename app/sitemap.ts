import { cacheLife } from "next/cache";
import type { MetadataRoute } from "next";
import { getBrandOptions } from "@/lib/brand-utils";
import { supabase } from "@/lib/supabase";

const siteUrl = "https://beautys.ma";
const productPageSize = 1000;

type SitemapProduct = {
  id: number;
  brand: string | null;
  category: string | null;
};

async function getSitemapProducts(): Promise<SitemapProduct[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

  const products: SitemapProduct[] = [];
  for (let from = 0; ; from += productPageSize) {
    const { data, error } = await supabase
      .from("products")
      .select("id, brand, category")
      .order("id", { ascending: true })
      .range(from, from + productPageSize - 1)
      .returns<SitemapProduct[]>();

    if (error) {
      console.error("Could not load products for sitemap:", error.message);
      throw new Error("Impossible de générer le sitemap des produits.");
    }

    const page = data ?? [];
    products.push(...page);
    if (page.length < productPageSize) break;
  }

  return products;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getSitemapProducts();
  const now = new Date();
  const staticPaths = [
    "",
    "/marques",
    "/categorie/soin",
    "/categorie/maquillage",
    "/categorie/cheveux",
    "/categorie/parfums",
    "/categorie/parfum",
    "/categorie/corps-bain",
    "/korean-beauty",
    "/nouveautes-tendances",
    "/beautys-collection",
    "/bons-plans-cadeaux",
    "/faq",
    "/livraison",
    "/paiement",
    "/retours",
    "/a-propos",
    "/engagements",
    "/nouveautes",
    "/promotions",
    "/besoin/acne",
    "/besoin/peau-seche",
    "/besoin/taches",
    "/besoin/anti-age",
  ];
  const brands = getBrandOptions(
    products.flatMap((product) =>
      typeof product.brand === "string" ? [product.brand] : [],
    ),
  );

  return [
    ...staticPaths.map((path) => ({
      url: new URL(path, siteUrl).toString(),
      lastModified: now,
      changeFrequency:
        path === "/nouveautes" ||
        path === "/promotions" ||
        path === "/nouveautes-tendances" ||
        path === "/bons-plans-cadeaux"
          ? ("daily" as const)
          : ("weekly" as const),
      priority:
        path === ""
          ? 1
          : path === "/nouveautes" ||
              path === "/promotions" ||
              path === "/nouveautes-tendances" ||
              path === "/bons-plans-cadeaux"
            ? 0.9
            : path.startsWith("/besoin/")
              ? 0.8
              : path === "/categorie/parfum" ||
                  path === "/categorie/corps-bain" ||
                  path === "/korean-beauty" ||
                  path === "/beautys-collection"
                ? 0.8
            : 0.7,
    })),
    ...brands.map((brand) => ({
      url: new URL(`/marques/${brand.slug}`, siteUrl).toString(),
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...products.flatMap((product) =>
      Number.isSafeInteger(product.id) && product.id > 0
        ? [
            {
              url: new URL(`/produit/${product.id}`, siteUrl).toString(),
              lastModified: now,
              changeFrequency: "weekly" as const,
              priority: 0.8,
            },
          ]
        : [],
    ),
  ];
}
