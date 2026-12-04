import Link from "next/link";
import { Search, Heart } from "lucide-react";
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
  is_bestseller: boolean;
};

export const instant = false;

async function getProducts(category?: string, search?: string, limit = 5) {
  let query = supabase.from("products").select("*");

  if (category) {
    query = query.eq("category", category);
  }
  if (search) {
    query = query.or(`name.ilike.%${search}%,brand.ilike.%${search}%`);
  }

  return query.limit(limit).returns<Product[]>();
}

async function ProductSection({
  title,
  category,
  search,
  limit = 5,
  showEmptyState = false,
  id,
}: {
  title: string;
  category?: string;
  search?: string;
  limit?: number;
  showEmptyState?: boolean;
  id?: string;
}) {
  const { data: products, error } = await getProducts(category, search, limit);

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

  return (
    <section id={id} className="container mx-auto px-4 py-8 border-b border-gray-100">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl md:text-2xl font-bold text-gray-900">{title}</h2>
        <Link
          href={category ? `/?category=${encodeURIComponent(category)}` : "/"}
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
              isBestseller={product.is_bestseller}
              badge={product.is_bestseller ? "BEAUTY5 -5%" : product.category}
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
  }>;
}) {
  const resolvedParams = await searchParams;
  const searchQuery = typeof resolvedParams.search === "string" ? resolvedParams.search : "";
  const categoryQuery = typeof resolvedParams.category === "string" ? resolvedParams.category : "";
  const hasFilters = Boolean(searchQuery || categoryQuery);
  const categoryFilter = categoryQuery && categoryQuery !== "Marques" ? categoryQuery : undefined;
  const filteredTitle = searchQuery
    ? `Résultats pour "${searchQuery}"`
    : categoryQuery === "Marques"
      ? "Les nouveautés marques"
      : categoryQuery;

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-[#0c1f1c] text-white text-[10px] font-medium tracking-[0.2em] uppercase py-2.5 text-center">
        Livraison offerte dès 300 DH • -5% avec BEAUTY5 sur une sélection de parfums ✨
      </div>

      <header className="sticky top-0 z-50 border-b border-gray-100 bg-white">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <Link href="/" className="flex-shrink-0 flex flex-col items-center">
            <span className="font-[family-name:var(--font-el-messiri)] text-black text-3xl font-semibold tracking-wider leading-none">
              BEAUTYS
            </span>
            <span className="font-[family-name:var(--font-el-messiri)] text-black text-[9px] font-medium tracking-[0.5em] leading-none mt-1 ml-1">
              MOROCCO
            </span>
          </Link>

          <form action="/" role="search" className="flex-1 max-w-2xl relative hidden md:block">
            <input
              type="text"
              name="search"
              defaultValue={searchQuery}
              placeholder="Rechercher un produit, une marque..."
              className="w-full bg-gray-50 border border-gray-200 rounded-full py-2.5 px-12 text-sm focus:outline-none focus:border-black transition-all"
            />
            {categoryQuery && <input type="hidden" name="category" value={categoryQuery} />}
            <Search className="absolute left-4 top-3 text-gray-500 w-4 h-4" aria-hidden="true" />
          </form>

          <div className="flex items-center gap-6 text-black">
            <UserNav />
            <Link href="#" className="flex flex-col items-center gap-1 text-[10px] hover:text-pink-600">
              <Heart className="w-5 h-5" strokeWidth={1.5} />
              <span className="hidden md:block">Favoris</span>
            </Link>
            <CartLink />
          </div>
        </div>

        <nav className="overflow-x-auto border-t border-gray-50">
          <ul className="container mx-auto min-w-max px-4 py-3 flex items-center justify-center gap-6 md:gap-8 text-[11px] font-bold text-gray-700 uppercase tracking-wider">
            <li><Link href="/" className="hover:text-pink-600">Nouveautés</Link></li>
            <li><Link href="/?category=Parfums" className="hover:text-pink-600">Parfums</Link></li>
            <li><Link href="/?category=Maquillage" className="hover:text-pink-600">Maquillage</Link></li>
            <li><Link href="/?category=Soin" className="hover:text-pink-600">Soin</Link></li>
            <li><Link href="/?category=Cheveux" className="hover:text-pink-600">Cheveux</Link></li>
            <li><Link href="/?category=Marques" className="hover:text-pink-600">Marques</Link></li>
          </ul>
        </nav>
      </header>

      <main className="pb-20">
        <section className="container mx-auto px-4 py-6">
          <div className="relative w-full h-[400px] md:h-[500px] rounded-lg overflow-hidden flex items-center bg-gray-100">
            <div className="z-10 px-8 md:px-16 md:w-1/2">
              <span className="inline-block mb-4 rounded-sm bg-black px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                Black Friday
              </span>
              <h1 className="text-3xl md:text-5xl font-bold text-gray-900 mb-4 leading-tight">
                Jusqu&apos;à <span className="text-pink-600">-30%</span>
                <br />
                sur la beauté
              </h1>
              <p className="text-gray-600 mb-6 text-sm md:text-base">
                Profitez bientôt de nos offres Black Friday. En attendant, utilisez BEAUTY5
                sur une sélection de parfums.
              </p>
              <Link
                href="#catalog"
                className="inline-block rounded-full bg-black px-8 py-3 text-sm font-bold text-white transition-colors hover:bg-gray-800"
              >
                Découvrir
              </Link>
            </div>
            <div className="hidden md:block absolute right-0 top-0 h-full w-1/2">
              <img
                src="https://images.unsplash.com/photo-1596462502278-27bfdc403348?q=80&w=1000&auto=format&fit=crop"
                alt="Beauty products"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        {!hasFilters && (
          <section className="container mx-auto px-4 pb-10">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Link
                href="/?category=Parfums"
                className="group relative h-48 overflow-hidden rounded-lg bg-gray-100"
              >
                <img
                  src="https://images.unsplash.com/photo-1617897903246-719242758050?q=80&w=800&auto=format&fit=crop"
                  alt="Coffrets beauté"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 flex flex-col justify-center bg-black/20 p-8">
                  <h2 className="mb-2 text-xl font-bold text-white">Idées cadeaux</h2>
                  <p className="mb-4 text-xs text-white">Découvrez nos coffrets exclusifs</p>
                  <span className="w-max rounded-full bg-white px-6 py-2 text-xs font-bold text-black">
                    Découvrir
                  </span>
                </div>
              </Link>
              <Link
                href="/?category=Parfums"
                className="group relative h-48 overflow-hidden rounded-lg bg-gray-100"
              >
                <img
                  src="https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=800&auto=format&fit=crop"
                  alt="Sélection de soins et parfums"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 flex flex-col justify-center bg-black/20 p-8">
                  <h2 className="mb-2 text-xl font-bold text-white">Nos best-sellers</h2>
                  <p className="mb-4 text-xs text-white">
                    Découvrez les produits sélectionnés par nos conseillers
                  </p>
                  <span className="w-max rounded-full bg-white px-6 py-2 text-xs font-bold text-black">
                    Découvrir
                  </span>
                </div>
              </Link>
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
              limit={10}
              showEmptyState
            />
          ) : (
            <>
              <ProductSection
                id="catalog"
                title="Jusqu'à -25% : Soins et Maquillage"
                category="Soin"
              />
              <ProductSection
                title="Sélectionnés par nos conseillers beauté"
                category="Parfums"
              />
              <ProductSection title="Les nouveautés marques" limit={10} />
            </>
          )}
        </Suspense>

        {!hasFilters && (
          <>
          <section className="container mx-auto px-4 py-12 border-b border-gray-100 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-8">Les marques populaires</h2>
            <div className="flex flex-wrap justify-center gap-8 opacity-50 grayscale hover:grayscale-0 transition duration-500">
              <span className="text-2xl font-bold font-serif">CeraVe</span>
              <span className="text-2xl font-bold font-serif">The Ordinary</span>
              <span className="text-2xl font-bold font-serif">La Roche-Posay</span>
              <span className="text-2xl font-bold font-serif">Cetaphil</span>
            </div>
          </section>

          <section className="bg-gray-50 py-16">
            <div className="container mx-auto max-w-3xl px-4 text-center">
              <h2 className="mb-2 text-2xl font-bold text-gray-900">Newsletter beauté</h2>
              <p className="mb-6 text-sm text-gray-500">
                Recevez nos nouveautés, actualités et offres beauté par email.
              </p>
              <div className="flex flex-col justify-center gap-2 sm:flex-row">
                <input
                  type="email"
                  placeholder="Votre adresse email"
                  aria-label="Votre adresse email"
                  disabled
                  className="w-full rounded-md border border-gray-300 px-6 py-3 text-sm disabled:cursor-not-allowed disabled:bg-gray-100 sm:w-80"
                />
                <button
                  type="button"
                  disabled
                  className="rounded-md bg-black px-8 py-3 text-sm font-bold text-white opacity-50"
                >
                  Bientôt disponible
                </button>
              </div>
              <p className="mt-3 text-xs text-gray-500" role="status">
                L&apos;inscription à la newsletter n&apos;est pas encore activée.
              </p>
            </div>
          </section>

          <section className="bg-gray-50 py-12">
            <div className="container mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              <div>
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm">🚚</div>
                <h3 className="font-bold text-sm">Livraison offerte</h3>
                <p className="text-xs text-gray-500 mt-1">Dès 300 DH d&apos;achat</p>
              </div>
              <div>
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm">💳</div>
                <h3 className="font-bold text-sm">Paiement sécurisé</h3>
                <p className="text-xs text-gray-500 mt-1">À la livraison</p>
              </div>
              <div>
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm">🔄</div>
                <h3 className="font-bold text-sm">Retours faciles</h3>
                <p className="text-xs text-gray-500 mt-1">Sous 14 jours</p>
              </div>
              <div>
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm">🎁</div>
                <h3 className="font-bold text-sm">Cadeaux</h3>
                <p className="text-xs text-gray-500 mt-1">Emballage offert</p>
              </div>
            </div>
          </section>
          </>
        )}
      </main>
    </div>
  );
}
