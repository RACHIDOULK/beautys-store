import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryCatalogClient from "@/components/CategoryCatalogClient";
import type { Product } from "@/components/ProductCard";
import { getCatalogBrands } from "@/lib/brands";
import { supabase } from "@/lib/supabase";

const siteUrl = "https://beautys.ma";
const defaultImage =
  "https://placehold.co/800x800/FAF8F6/8C857E?text=Beautys.ma";

type BrandPageProps = {
  params: Promise<{ slug: string }>;
};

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

export async function generateMetadata({
  params,
}: BrandPageProps): Promise<Metadata> {
  const [{ slug }, brandResult] = await Promise.all([
    params,
    getCatalogBrands(),
  ]);

  if (brandResult.error) {
    console.error("Could not load catalog brands for metadata:", brandResult.error);
    throw new Error("Impossible de charger les marques.");
  }

  const brand = brandResult.brands.find((item) => item.slug === slug);
  if (!brand) {
    return { title: "Marque introuvable | Beautys Morocco" };
  }

  const { products, error } = await getBrandProducts(brand.name);
  if (error) {
    console.error(`Could not load products for brand metadata "${brand.name}":`, error);
  }

  const representativeProduct = products[0];
  const image =
    representativeProduct?.images?.find(
      (candidate) => typeof candidate === "string" && candidate.length > 0,
    ) ||
    representativeProduct?.image_url ||
    defaultImage;
  const title = `${brand.name} — Produits Authentiques au Maroc | Beautys.ma`;
  const description = `Découvrez toute la sélection ${brand.name} authentique sur Beautys.ma avec livraison partout au Maroc et paiement à la livraison.`;
  const brandUrl = new URL(`/marques/${brand.slug}`, siteUrl).toString();

  return {
    title,
    description,
    alternates: { canonical: brandUrl },
    openGraph: {
      type: "website",
      url: brandUrl,
      siteName: "Beautys Morocco",
      locale: "fr_MA",
      title,
      description,
      images: [{ url: image, alt: brand.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function BrandDetailPage({ params }: BrandPageProps) {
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
