import Link from "next/link";
import { cacheLife } from "next/cache";
import ProductCard from "@/components/ProductCard";
import { supabase } from "@/lib/supabase";

type Product = {
  id: number;
  brand: string;
  name: string;
  price: number;
  old_price: number | null;
  rating: number;
  image_url: string;
  category: string | null;
  is_bestseller?: boolean;
};

type SkinConcern = "acne" | "dry-skin";

type HomeProductsResult = {
  products: Product[];
  error: string | null;
};

export const instant = false;

async function getHomeProducts(
  category: string,
  search: string,
  brand: string,
  concern: SkinConcern | undefined,
  limit: number,
): Promise<HomeProductsResult> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

  let query = supabase.from("products").select("*");

  if (category && category !== "Marques") {
    query = query.eq("category", category);
  }
  if (brand) {
    query = query.eq("brand", brand);
  }
  if (search) {
    query = query.or(
      `name.ilike.%${search}%,brand.ilike.%${search}%,description.ilike.%${search}%`,
    );
  }
  if (concern === "acne") {
    query = query.or(
      "name.ilike.%acné%,name.ilike.%acne%,description.ilike.%acné%,description.ilike.%acne%,description.ilike.%bouton%",
    );
  } else if (concern === "dry-skin") {
    query = query.or(
      "name.ilike.%sèche%,name.ilike.%seche%,description.ilike.%sèche%,description.ilike.%seche%,description.ilike.%dry skin%",
    );
  }

  const { data, error } = await query
    .order("id", { ascending: false })
    .limit(limit)
    .returns<Product[]>();

  if (error) {
    return { products: [], error: error.message };
  }

  return { products: data ?? [], error: null };
}

const featuredBrands = [
  { name: "ISDIN", slug: "isdin", description: "Photoprotection & dermatologie" },
  { name: "CeraVe", slug: "cerave", description: "Céramides essentiels" },
  {
    name: "The Ordinary",
    slug: "the-ordinary",
    description: "Actifs purs & ciblés",
  },
  {
    name: "La Roche-Posay",
    slug: "la-roche-posay",
    description: "Peaux sensibles",
  },
];

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string | string[];
    category?: string | string[];
    brand?: string | string[];
    concern?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const searchQuery = typeof params.search === "string" ? params.search : "";
  const categoryQuery =
    typeof params.category === "string" ? params.category : "";
  const brandQuery = typeof params.brand === "string" ? params.brand : "";
  const concernQuery =
    typeof params.concern === "string" ? params.concern : "";
  const concernFilter: SkinConcern | undefined =
    concernQuery === "acne" || concernQuery === "dry-skin"
      ? concernQuery
      : undefined;
  const hasFilters = Boolean(
    searchQuery || categoryQuery || brandQuery || concernFilter,
  );
  const result = await getHomeProducts(
    categoryQuery,
    searchQuery,
    brandQuery,
    concernFilter,
    hasFilters ? 12 : 8,
  );

  if (result.error) {
    console.error("Could not load home products:", result.error);
  }

  let productTitle =
    categoryQuery === "Marques"
      ? "Nos marques"
      : categoryQuery || "Nouveautés & Best-sellers";
  if (concernFilter === "acne") productTitle = "Soins anti-imperfections";
  if (concernFilter === "dry-skin") productTitle = "Soins pour peau sèche";
  if (brandQuery) productTitle = brandQuery;
  if (searchQuery) productTitle = `Résultats pour « ${searchQuery} »`;

  return (
    <div className="bg-white">
      {!hasFilters && (
        <>
          <section className="border-b border-[#EAE6E1] bg-[#FAF8F6]">
            <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-2 lg:px-8">
              <div className="space-y-6">
                <span className="inline-block text-xs font-semibold uppercase tracking-[0.2em] text-[#C58F99]">
                  100% Authentique · Maroc
                </span>
                <h1 className="text-3xl font-light leading-tight text-[#1F1F1F] sm:text-5xl">
                  Le meilleur de la{" "}
                  <span className="font-normal">Beauté mondiale</span>, livré
                  chez vous.
                </h1>
                <p className="max-w-lg text-sm leading-relaxed text-[#6B655F] sm:text-base">
                  Une sélection rigoureuse des soins dermatologiques et
                  cosmétiques les plus efficaces : ISDIN, CeraVe, The Ordinary
                  et La Roche-Posay.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link
                    href="/#catalog"
                    className="rounded-full bg-[#1F1F1F] px-7 py-3 text-sm text-white transition hover:bg-[#383838]"
                  >
                    Découvrir la sélection
                  </Link>
                  <Link
                    href="/?category=Marques"
                    className="rounded-full border border-[#EAE6E1] bg-white px-7 py-3 text-sm text-[#1F1F1F] transition hover:border-[#1F1F1F]"
                  >
                    Nos marques
                  </Link>
                </div>
              </div>

              <div className="rounded-2xl border border-[#EAE6E1] bg-white p-8 shadow-sm">
                <p className="mb-4 text-xs uppercase tracking-widest text-[#8C857E]">
                  Explorer par besoin
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/?category=Soin&concern=acne"
                    className="rounded-xl border border-transparent bg-[#FAF8F6] p-4 transition hover:border-[#D8C3C8] hover:bg-[#F3ECEE]"
                  >
                    <p className="text-sm font-medium text-[#1F1F1F]">
                      Acné &amp; Boutons
                    </p>
                    <p className="mt-1 text-xs text-[#7A746E]">
                      Purifier &amp; apaiser
                    </p>
                  </Link>
                  <Link
                    href="/?category=Soin&concern=dry-skin"
                    className="rounded-xl border border-transparent bg-[#FAF8F6] p-4 transition hover:border-[#D8C3C8] hover:bg-[#F3ECEE]"
                  >
                    <p className="text-sm font-medium text-[#1F1F1F]">
                      Peau Sèche
                    </p>
                    <p className="mt-1 text-xs text-[#7A746E]">
                      Hydratation intense
                    </p>
                  </Link>
                  <Link
                    href="/?category=Soin&search=ISDIN"
                    className="rounded-xl border border-transparent bg-[#FAF8F6] p-4 transition hover:border-[#D8C3C8] hover:bg-[#F3ECEE]"
                  >
                    <p className="text-sm font-medium text-[#1F1F1F]">
                      Protection SPF
                    </p>
                    <p className="mt-1 text-xs text-[#7A746E]">
                      ISDIN &amp; solaires
                    </p>
                  </Link>
                  <Link
                    href="/?category=Soin&search=taches"
                    className="rounded-xl border border-transparent bg-[#FAF8F6] p-4 transition hover:border-[#D8C3C8] hover:bg-[#F3ECEE]"
                  >
                    <p className="text-sm font-medium text-[#1F1F1F]">
                      Taches &amp; Éclat
                    </p>
                    <p className="mt-1 text-xs text-[#7A746E]">
                      Unifier le teint
                    </p>
                  </Link>
                </div>
              </div>
            </div>
          </section>

          <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-lg font-medium text-[#1F1F1F]">
                Nos Marques Phares
              </h2>
              <Link
                href="/?category=Marques"
                className="text-xs text-[#8C857E] underline transition hover:text-[#1F1F1F]"
              >
                Voir toutes les marques
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {featuredBrands.map((brand) => (
                <Link
                  key={brand.slug}
                  href={`/?brand=${encodeURIComponent(brand.name)}`}
                  className="rounded-xl border border-[#EAE6E1] bg-white p-5 text-center transition hover:bg-[#FAF8F6]"
                >
                  <p className="text-base font-semibold tracking-wide text-[#1F1F1F]">
                    {brand.name}
                  </p>
                  <p className="mt-1 text-xs text-[#8C857E]">
                    {brand.description}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}

      <section
        id="catalog"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-medium text-[#1F1F1F]">
              {productTitle}
            </h2>
            {!hasFilters && (
              <p className="mt-1 text-xs text-[#7A746E]">
                Les soins les plus demandés au Maroc
              </p>
            )}
          </div>
          {!hasFilters && (
            <Link
              href="/#catalog"
              className="border-b border-[#1F1F1F] pb-0.5 text-xs font-medium text-[#1F1F1F] transition hover:border-[#C58F99] hover:text-[#C58F99]"
            >
              Voir tout
            </Link>
          )}
        </div>

        {result.error ? (
          <p
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-10 text-center text-sm text-red-700"
            role="alert"
          >
            Une erreur est survenue pendant le chargement des produits.
          </p>
        ) : result.products.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
            {result.products.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                brand={product.brand}
                name={product.name}
                price={product.price}
                oldPrice={product.old_price}
                image={product.image_url}
                rating={product.rating}
                category={product.category}
                isBestseller={product.is_bestseller === true}
                badge={
                  product.is_bestseller === true ? "BEAUTY5 -5%" : product.category
                }
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-[#EAE6E1] bg-[#FAF8F6] py-14 text-center">
            <p className="text-sm text-[#6B655F]">
              {hasFilters
                ? "Aucun produit ne correspond à votre recherche."
                : "Aucun produit disponible pour le moment."}
            </p>
            {!hasFilters && (
              <p className="mt-2 text-xs text-[#8C857E]">
                Ajoutez des produits dans Supabase pour les afficher ici.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
