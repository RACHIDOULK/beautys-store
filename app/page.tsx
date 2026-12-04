import Link from "next/link";
import { Search, Heart, ChevronDown } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import CartLink from "@/components/CartLink";
import UserNav from "@/components/UserNav";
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
    <div className="min-h-screen bg-white">
      <div className="bg-black py-2.5 text-center text-[10px] font-medium uppercase tracking-[0.2em] text-white md:text-xs">
        <span>🚚 Livraison partout au Maroc</span>
        <span className="hidden px-2 md:inline">|</span>
        <span className="hidden md:inline">💰 Paiement à la livraison (Cash)</span>
      </div>

      <header className="sticky top-0 z-50 border-b border-gray-100 bg-white">
        <div className="container mx-auto flex items-center justify-between gap-4 px-4 py-5">
          <Link href="/" className="flex-shrink-0 flex flex-col items-center">
            <span className="font-[family-name:var(--font-el-messiri)] text-3xl font-semibold leading-none tracking-wider text-black md:text-4xl">
              BEAUTYS
            </span>
            <span className="ml-1 mt-1 font-[family-name:var(--font-el-messiri)] text-[9px] font-medium leading-none tracking-[0.5em] text-black">
              MOROCCO
            </span>
          </Link>

          <form action="/" role="search" className="relative mx-4 hidden max-w-2xl flex-1 md:block lg:mx-8">
            <input
              type="text"
              name="search"
              defaultValue={searchQuery}
              placeholder="Rechercher un produit (CeraVe, The Ordinary...)"
              className="w-full rounded-full border border-gray-200 bg-gray-50 px-12 py-2.5 text-sm transition-all focus:border-black focus:outline-none"
            />
            {categoryQuery && <input type="hidden" name="category" value={categoryQuery} />}
            {brandQuery && <input type="hidden" name="brand" value={brandQuery} />}
            {concernFilter && <input type="hidden" name="concern" value={concernFilter} />}
            <Search className="absolute left-4 top-3 h-4 w-4 text-gray-500" aria-hidden="true" />
          </form>

          <div className="flex items-center gap-6 text-black">
            <UserNav />
            <Link href="#" className="flex flex-col items-center gap-1 text-[10px] transition hover:text-pink-600">
              <Heart className="w-5 h-5" strokeWidth={1.5} />
              <span className="hidden md:block">Favoris</span>
            </Link>
            <CartLink />
          </div>
        </div>

        <nav aria-label="Navigation principale" className="relative border-t border-gray-100">
          <ul className="container mx-auto flex flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-gray-800 md:gap-8 md:text-[12px] md:tracking-widest">
            <li className="pb-2">
              <Link href="/" className="transition-colors hover:text-pink-600">Nouveautés</Link>
            </li>
            <li className="relative">
              <details className="group">
                <summary className="flex cursor-pointer list-none select-none items-center gap-1 pb-2 transition-colors hover:text-pink-600 [&::-webkit-details-marker]:hidden">
                  Soin Visage
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                </summary>
                <div className="absolute left-1/2 top-full z-[60] mt-1 hidden w-64 -translate-x-1/2 rounded-md border border-gray-100 bg-white p-5 shadow-2xl group-hover:block group-focus-within:block group-open:block">
                  <ul className="space-y-3 text-xs font-medium normal-case tracking-normal text-gray-600">
                    <li className="mb-2 text-[10px] font-bold uppercase tracking-wider text-black">
                      Par Marque
                    </li>
                    <li><Link href="/?category=Soin&brand=CeraVe" className="hover:text-pink-600 hover:underline">CeraVe</Link></li>
                    <li><Link href="/?category=Soin&brand=The%20Ordinary" className="hover:text-pink-600 hover:underline">The Ordinary</Link></li>
                    <li><Link href="/?category=Soin&brand=La%20Roche-Posay" className="hover:text-pink-600 hover:underline">La Roche-Posay</Link></li>
                    <li className="mb-2 mt-4 text-[10px] font-bold uppercase tracking-wider text-black">
                      Par Problème
                    </li>
                    <li><Link href="/?category=Soin&concern=acne" className="hover:text-pink-600 hover:underline">Acné &amp; Boutons</Link></li>
                    <li><Link href="/?category=Soin&concern=dry-skin" className="hover:text-pink-600 hover:underline">Peau Sèche</Link></li>
                  </ul>
                </div>
              </details>
            </li>
            <li className="pb-2">
              <Link href="/?category=Maquillage" className="transition-colors hover:text-pink-600">Maquillage</Link>
            </li>
            <li className="pb-2">
              <Link href="/?category=Cheveux" className="transition-colors hover:text-pink-600">Cheveux</Link>
            </li>
            <li className="pb-2">
              <Link href="/?category=Marques" className="transition-colors hover:text-pink-600">Marques</Link>
            </li>
            <li className="pb-2 font-extrabold text-red-600 transition-colors hover:text-red-700">
              <Link href="/?category=Parfums">Promotions</Link>
            </li>
          </ul>
        </nav>
      </header>

      <main className="pb-20">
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
      </main>
    </div>
  );
}
