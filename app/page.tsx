import Image from "next/image";
import Link from "next/link";
import { cacheLife } from "next/cache";
import ProductCard, { type Product } from "@/components/ProductCard";
import BrandsAndIconsSlider from "@/components/BrandsAndIconsSlider";
import { getCatalogBrands } from "@/lib/brands";
import { getBrandOptions } from "@/lib/brand-utils";
import brandLogoManifest from "@/public/brands/manifest.json";
import { supabase } from "@/lib/supabase";

type SkinConcern = "acne" | "dry-skin";
const hiddenBrandSlugs = new Set(["complemax", "vita-nature"]);

type HomeProductsResult = {
  products: Product[];
  error: string | null;
};

const promotions = [
  {
    title: "Nos cadeaux incontournables",
    description:
      "Une sélection de coffrets et soins beauté parmi les plus désirés.",
    image:
      "https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&w=700&q=80",
    imageAlt: "Nos cadeaux incontournables",
    imageBackground: "bg-[#F8DCE3]",
    href: "/bons-plans-cadeaux",
    buttonLabel: "Découvrir",
    note: "Livraison rapide 24h-48h partout au Maroc.",
  },
  {
    title: "Routine Éclat & Hydratation",
    description:
      "Adoptez les essentiels dermocosmétiques. Une peau éclatante, sans effort.",
    image:
      "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=700&q=80",
    imageAlt: "Routine Éclat & Hydratation",
    imageBackground: "bg-[#F4F3F1]",
    href: "/categorie/soin",
    buttonLabel: "Découvrir",
    note: "Produits 100% authentiques avec paiement à la livraison.",
  },
];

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
  const [result, brandResult] = await Promise.all([
    getHomeProducts(
      categoryQuery,
      searchQuery,
      brandQuery,
      concernFilter,
      12,
    ),
    !hasFilters ? getCatalogBrands() : Promise.resolve({ brands: [], error: null }),
  ]);

  if (result.error) {
    console.error("Could not load home products:", result.error);
  }
  if (brandResult.error) {
    console.error("Could not load homepage brands:", brandResult.error);
  }

  let productTitle =
    categoryQuery === "Marques"
      ? "Nos marques"
      : categoryQuery || "Jusqu'à -25% : coffrets soin et maquillage";
  if (concernFilter === "acne") productTitle = "Soins anti-imperfections";
  if (concernFilter === "dry-skin") productTitle = "Soins pour peau sèche";
  if (brandQuery) productTitle = brandQuery;
  if (searchQuery) productTitle = `Résultats pour « ${searchQuery} »`;

  const firstRow = result.products.slice(0, 6);
  const secondRow = result.products.slice(6, 12);

  return (
    <div className="mx-auto w-full max-w-[1440px] pb-10">
      {!hasFilters && (
        <>
          <section className="relative flex h-[150vw] max-h-[565px] w-full items-end justify-center overflow-hidden rounded-2xl bg-gradient-to-r from-[#F3E5EC] via-[#ECE7F2] to-[#E6ECF5] px-4 py-4 lg:h-[446px] lg:max-h-none lg:items-center lg:justify-end lg:px-[88px] lg:py-8">
            <Image
              src="https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1400&q=80"
              alt="Sélection Beautys.ma"
              fill
              priority
              sizes="100vw"
              unoptimized
              className="object-cover object-left opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-white/40" />

            <div className="relative z-10 w-full max-w-[480px] bg-white p-4 shadow-sm sm:p-6">
              <h1 className="text-xl font-bold leading-snug text-[#1F1F1F] sm:text-[24px]">
                Offre coffrets &amp; soins
              </h1>

              <div className="mt-3 flex items-center gap-3">
                <span className="inline-block border border-[#1F1F1F] px-2.5 py-0.5 text-xs font-bold text-[#1F1F1F]">
                  -25%
                </span>
                <p className="text-[13px] text-[#2D2D2D]">
                  Sur une sélection de soins et coffrets beauté.*
                </p>
              </div>

              <Link
                href="/bons-plans-cadeaux"
                className="mt-4 flex h-8 w-full items-center justify-center border border-[#1F1F1F] bg-white text-[13px] font-bold text-[#1F1F1F] transition-colors hover:bg-[#1F1F1F] hover:text-white"
              >
                Découvrir
              </Link>

              <p className="mt-3 text-[11px] text-[#6B655F]">
                *Offre valable dans la limite des stocks disponibles au Maroc.
              </p>
            </div>
          </section>

          <section className="mt-6 grid grid-cols-1 gap-6 px-4 lg:grid-cols-2">
            {promotions.map((promotion) => (
              <article
                key={promotion.title}
                className="grid grid-cols-1 overflow-hidden rounded-md border border-[#EAE6E1] bg-white sm:min-h-[208px] sm:grid-cols-[45.5%_54.5%]"
              >
                <div
                  className={`relative h-52 sm:h-full sm:min-h-[208px] ${promotion.imageBackground}`}
                >
                  <Image
                    src={promotion.image}
                    alt={promotion.imageAlt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 40vw, 25vw"
                    unoptimized
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-col justify-between p-3 sm:p-3">
                  <div>
                    <h2 className="text-[15px] font-bold text-[#1F1F1F]">
                      {promotion.title}
                    </h2>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#3D3D3D]">
                      {promotion.description}
                    </p>
                  </div>

                  <div className="mt-4">
                    <Link
                      href={promotion.href}
                      className="flex h-8 w-full items-center justify-center border border-[#1F1F1F] bg-white text-[12.5px] font-bold text-[#1F1F1F] transition-colors hover:bg-[#1F1F1F] hover:text-white"
                    >
                      {promotion.buttonLabel}
                    </Link>
                    <p className="mt-2 text-[10.5px] text-[#757575]">
                      {promotion.note}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </section>

          <BrandsAndIconsSlider
            brands={getBrandOptions([
              ...brandResult.brands.map((brand) => brand.name),
              ...brandLogoManifest.map((brand) => brand.name),
            ]).filter((brand) => !hiddenBrandSlugs.has(brand.slug))}
            products={result.products}
          />
        </>
      )}

      <section className={hasFilters ? "px-4 py-8" : "mt-6 px-4"}>
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#1F1F1F] sm:text-[21px]">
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
              href="/bons-plans-cadeaux"
              className="shrink-0 border border-[#DCD6CE] px-3.5 py-1.5 text-xs font-bold text-[#1F1F1F] transition-colors hover:border-[#1F1F1F]"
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
        ) : firstRow.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {firstRow.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                badge={
                  product.is_bestseller === true
                    ? "BEAUTY5 -5%"
                    : product.category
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

      {!hasFilters && secondRow.length > 0 && (
        <section className="mt-10 border-t border-[#F0ECE6] px-4 pt-4">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-[#1F1F1F] sm:text-[21px]">
              Nouveautés &amp; Tendances au Maroc
            </h2>
            <Link
              href="/nouveautes-tendances"
              className="shrink-0 border border-[#DCD6CE] px-3.5 py-1.5 text-xs font-bold text-[#1F1F1F] transition-colors hover:border-[#1F1F1F]"
            >
              Voir tout
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {secondRow.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                badge="Nouveau"
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
