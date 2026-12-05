import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { supabase } from "@/lib/supabase";
import { Suspense } from "react";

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

export const instant = false;

async function getProducts(
  category?: string,
  search?: string,
  limit = 5,
  brand?: string,
  concern?: SkinConcern,
) {
  let query = supabase.from("products").select("*");

  if (category) {
    query = query.eq("category", category);
  }
  if (brand) {
    query = query.eq("brand", brand);
  }
  if (search) {
    query = query.or(`name.ilike.%${search}%,brand.ilike.%${search}%`);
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
  return query.limit(limit).returns<Product[]>();
}

async function ProductSection({
  title,
  category,
  search,
  brand,
  concern,
  limit = 5,
  showEmptyState = false,
  id,
}: {
  title: string;
  category?: string;
  search?: string;
  brand?: string;
  concern?: SkinConcern;
  limit?: number;
  showEmptyState?: boolean;
  id?: string;
}) {
  const { data: products, error } = await getProducts(
    category,
    search,
    limit,
    brand,
    concern,
  );

  if (error) {
    console.error(`Could not load products for "${title}":`, error.message);
    return (
      <section id={id} className="container mx-auto px-4 py-8 border-b border-gray-100">
        <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-6">{title}</h2>
        <p className="text-center py-10 text-red-500" role="alert">
          حدث خطأ أثناء تحميل المنتجات.
        </p>
      </section>
    );
  }

  if (products.length === 0 && !showEmptyState) {
    return null;
  }

  const viewAllParams = new URLSearchParams();
  if (category) viewAllParams.set("category", category);
  if (brand) viewAllParams.set("brand", brand);
  if (concern) viewAllParams.set("concern", concern);
  if (search) viewAllParams.set("search", search);
  const viewAllHref = viewAllParams.toString()
    ? `/?${viewAllParams.toString()}`
    : "/";

  return (
    <section id={id} className="container mx-auto px-4 py-8 border-b border-gray-100">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl md:text-2xl font-bold text-gray-900">{title}</h2>
        <Link
          href={viewAllHref}
          className="text-sm font-bold text-gray-900 underline hover:text-pink-600"
        >
          Voir tout
        </Link>
      </div>

      {products.length === 0 ? (
        <p className="text-center py-10 text-gray-500">Aucun produit ne correspond à votre recherche.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              id={product.id}
              brand={product.brand}
              name={product.name}
              price={product.price}
              oldPrice={product.old_price}
              rating={product.rating}
              image={product.image_url}
              category={product.category}
              isBestseller={product.is_bestseller === true}
              badge={product.is_bestseller === true ? "BEAUTY5 -5%" : product.category}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string | string[];
    category?: string | string[];
    brand?: string | string[];
    concern?: string | string[];
  }>;
}) {
  const resolvedParams = await searchParams;
  const searchQuery = typeof resolvedParams.search === "string" ? resolvedParams.search : "";
  const categoryQuery = typeof resolvedParams.category === "string" ? resolvedParams.category : "";
  const brandQuery = typeof resolvedParams.brand === "string" ? resolvedParams.brand : "";
  const concernQuery = typeof resolvedParams.concern === "string" ? resolvedParams.concern : "";
  const concernFilter: SkinConcern | undefined =
    concernQuery === "acne" || concernQuery === "dry-skin" ? concernQuery : undefined;
  const hasFilters = Boolean(
    searchQuery || categoryQuery || brandQuery || concernFilter,
  );
  const categoryFilter = categoryQuery && categoryQuery !== "Marques" ? categoryQuery : undefined;
  let filteredTitle = categoryQuery === "Marques" ? "Les nouveautés marques" : categoryQuery;
  if (concernFilter === "acne") filteredTitle = "Soins anti-imperfections";
  if (concernFilter === "dry-skin") filteredTitle = "Soins pour peau sèche";
  if (brandQuery) filteredTitle = brandQuery;
  if (searchQuery) filteredTitle = `Résultats pour "${searchQuery}"`;

  return (
    <div className="bg-white">
      <div className="pb-20">
        {!hasFilters && (
          <section className="container mx-auto px-4 py-6">
            <div className="relative flex h-[400px] w-full items-center overflow-hidden rounded-lg bg-[#f8f8f8] md:h-[500px]">
              <div className="z-10 px-8 md:w-1/2 md:px-16">
                <span className="mb-4 inline-block rounded-sm bg-black px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                  Nouveautés
                </span>
                <h1 className="mb-4 text-4xl font-bold leading-tight text-gray-900 md:text-6xl">
                  Le meilleur de la
                  <br />
                  <span className="text-pink-600">Beauté</span> mondiale
                </h1>
                <p className="mb-8 text-sm text-gray-600 md:text-base">
                  CeraVe, The Ordinary, La Roche-Posay... 100% authentique.
                </p>
                <Link
                  href="#catalog"
                  className="inline-block rounded-full bg-black px-8 py-3 text-sm font-bold text-white transition-colors hover:bg-gray-800"
                >
                  Découvrir
                </Link>
              </div>
              <div className="absolute right-0 top-0 hidden h-full w-1/2 md:block">
                <img
                  src="https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=1000&auto=format&fit=crop"
                  alt="Produits de beauté"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </section>
        )}

        <Suspense fallback={<div className="text-center py-10">Chargement...</div>}>
          {hasFilters ? (
            <ProductSection
              id="catalog"
              title={filteredTitle}
              category={categoryFilter}
              search={searchQuery}
              brand={brandQuery || undefined}
              concern={concernFilter}
              limit={10}
              showEmptyState
            />
          ) : (
            <>
              <ProductSection
                id="catalog"
                title="Les incontournables CeraVe"
                category="Soin"
                brand="CeraVe"
              />
              <ProductSection
                title="La sélection The Ordinary"
                category="Soin"
                brand="The Ordinary"
              />
              <ProductSection title="Les nouveautés marques" limit={10} />
            </>
          )}
        </Suspense>

        {!hasFilters && (
          <section className="mt-10 bg-gray-50 py-12">
            <div className="container mx-auto grid grid-cols-2 gap-6 px-4 text-center md:grid-cols-4">
              <div>
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-xl shadow-sm">🇲🇦</div>
                <h2 className="text-sm font-bold">Livraison 24h-48h</h2>
                <p className="mt-1 text-xs text-gray-500">Partout au Maroc</p>
              </div>
              <div>
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-xl shadow-sm">💵</div>
                <h2 className="text-sm font-bold">Paiement à la livraison</h2>
                <p className="mt-1 text-xs text-gray-500">Payez en espèces</p>
              </div>
              <div>
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-xl shadow-sm">✅</div>
                <h2 className="text-sm font-bold">100% Authentique</h2>
                <p className="mt-1 text-xs text-gray-500">Produits originaux</p>
              </div>
              <div>
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-xl shadow-sm">💬</div>
                <h2 className="text-sm font-bold">Support WhatsApp</h2>
                <p className="mt-1 text-xs text-gray-500">7j/7</p>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
