import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryCatalogClient from "@/components/CategoryCatalogClient";
import type { Product } from "@/components/ProductCard";
import { getCatalogBrands } from "@/lib/brands";
import { supabase } from "@/lib/supabase";

type ConcernFilter = "acne" | "dryness" | "spots" | "anti-aging";

type Concern = {
  defaultConcern: ConcernFilter;
  title: string;
  subtitle: string;
  seoDescription: string;
};

const concernMap: Record<string, Concern> = {
  acne: {
    defaultConcern: "acne",
    title: "Acné & Imperfections",
    subtitle:
      "Soins purifiants, nettoyants doux et actifs ciblés pour apaiser les imperfections.",
    seoDescription:
      "Découvrez notre sélection anti-acné et imperfections (CeraVe, La Roche-Posay, The Ordinary) 100% authentique avec livraison rapide au Maroc.",
  },
  "peau-seche": {
    defaultConcern: "dryness",
    title: "Peau Sèche & Déshydratée",
    subtitle:
      "Hydratation intense, céramides et acide hyaluronique pour restaurer la barrière cutanée.",
    seoDescription:
      "Soins hydratants et réparateurs pour peau sèche et déshydratée disponibles au Maroc avec paiement à la livraison sur Beautys.ma.",
  },
  taches: {
    defaultConcern: "spots",
    title: "Taches & Éclat du Teint",
    subtitle:
      "Sérums unifiants, vitamine C, niacinamide et protection solaire quotidienne.",
    seoDescription:
      "Traitez les taches pigmentaires et ravivez l’éclat de votre teint avec des soins authentiques livrés partout au Maroc.",
  },
  "anti-age": {
    defaultConcern: "anti-aging",
    title: "Soins Anti-Âge & Fermeté",
    subtitle:
      "Rétinol, peptides et antioxydants pour préserver la jeunesse et l’élasticité de la peau.",
    seoDescription:
      "Sélection de soins anti-âge et fermeté 100% authentiques avec livraison rapide et paiement à la livraison au Maroc.",
  },
};

async function getConcernCatalog(): Promise<{
  products: Product[];
  brands: { id: string; name: string; slug: string }[];
  error: string | null;
}> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

  const brandPromise = getCatalogBrands();
  const products: Product[] = [];
  const pageSize = 1000;
  let productError: string | null = null;

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("id", { ascending: false })
      .range(from, from + pageSize - 1)
      .returns<Product[]>();

    if (error) {
      productError = error.message;
      break;
    }

    const page = data ?? [];
    products.push(...page);
    if (page.length < pageSize) break;
  }

  const brandResult = await brandPromise;
  if (productError) {
    return {
      products: [],
      brands: brandResult.brands,
      error: `Could not load products for concern pages: ${productError}`,
    };
  }

  const errors = brandResult.error
    ? `Could not load catalog brands: ${brandResult.error}`
    : null;

  return { products, brands: brandResult.brands, error: errors };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const concern = concernMap[slug];

  if (!concern) {
    return { title: "Soins par besoin | Beautys Morocco" };
  }

  return {
    title: `${concern.title} — Soins Authentiques au Maroc | Beautys.ma`,
    description: concern.seoDescription,
    alternates: {
      canonical: `https://beautys.ma/besoin/${slug}`,
    },
  };
}

export const instant = false;

export default async function BesoinDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const concern = concernMap[slug];

  if (!concern) {
    notFound();
  }

  const { products, brands, error } = await getConcernCatalog();
  if (error) {
    console.error(`Could not load concern page "${slug}":`, error);
  }

  return (
    <CategoryCatalogClient
      title={concern.title}
      subtitle={concern.subtitle}
      initialProducts={products}
      brands={brands}
      defaultConcern={concern.defaultConcern}
      loadError={error}
    />
  );
}
