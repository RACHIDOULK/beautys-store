import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Banknote, ShieldCheck, Sparkles, Star, Truck } from "lucide-react";
import AddToCartButton from "@/components/AddToCartButton";
import ProductGallery, { type GalleryMediaItem } from "@/components/ProductGallery";
import { ProductImageSelectionProvider } from "@/components/ProductImageSelectionContext";
import ProductDetailsAccordion from "@/components/ProductDetailsAccordion";
import ProductCard, { type Product } from "@/components/ProductCard";
import ProductFavoriteButton from "@/components/ProductFavoriteButton";
import ProductReviewSection from "@/components/ProductReviewSection";
import QuickOrderForm from "@/components/QuickOrderForm";
import ProductFormatPurchase from "@/components/ProductFormatPurchase";
import RoutineCompletion from "@/components/RoutineCompletion";
import { supabase } from "@/lib/supabase";
import type { ProductFormat } from "@/lib/product-formats";
import type { ProductRoutine } from "@/lib/product-routines";

const categorySlugs: Record<string, string> = {
  Soin: "soin",
  Maquillage: "maquillage",
  Cheveux: "cheveux",
  Parfums: "parfum",
  "Corps & Bain": "corps-bain",
  "Coffrets & Cadeaux": "bons-plans-cadeaux",
};

const siteUrl = "https://beautys.ma";
const defaultImage =
  "https://placehold.co/800x800/FAF8F6/8C857E?text=Beautys.ma";

type ProductDetails = {
  id: number;
  brand: string;
  name: string;
  price: number;
  old_price: number | null;
  rating: number;
  image_url: string;
  images: string[] | null;
  video_url?: string | null;
  category: string | null;
  short_description?: string | null;
  description: string | null;
  is_bestseller: boolean;
  sku?: string | null;
  stock?: number | null;
  status?: string | null;
  formats?: ProductFormat[] | null;
  routine_steps?: number[] | null;
  routines?: ProductRoutine[] | null;
  ingredients?: string | null;
  precautions_usage?: string | null;
  usage_tips?: string | null;
};

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

async function getProductById(productId: number): Promise<ProductDetails | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", productId)
    .maybeSingle();

  if (error) {
    console.error("Could not load product details:", error.message);
    throw new Error("Impossible de charger les détails du produit.");
  }

  return data as ProductDetails | null;
}

function parseProductId(slug: string): number | null {
  const productId = Number(slug);
  return Number.isSafeInteger(productId) && productId > 0 ? productId : null;
}

function getMainImage(product: ProductDetails): string {
  const imageFromGallery = product.images?.find(
    (image) => typeof image === "string" && image.length > 0,
  );
  return imageFromGallery || product.image_url || defaultImage;
}

function getCategoryHref(category: string | null): string | undefined {
  if (!category) return undefined;
  const root = Object.keys(categorySlugs).find(
    (candidate) => category === candidate || category.startsWith(`${candidate} >`),
  );
  if (!root) return undefined;
  return root === "Coffrets & Cadeaux"
    ? "/bons-plans-cadeaux"
    : `/categorie/${categorySlugs[root]}`;
}

async function getRelatedProducts(
  productId: number,
  category: string | null,
): Promise<Product[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

  let query = supabase
    .from("products")
    .select("*")
    .neq("id", productId)
    .eq("status", "active");

  if (category) query = query.eq("category", category);

  const { data, error } = await query
    .order("id", { ascending: false })
    .limit(5)
    .returns<Product[]>();

  if (error) {
    console.error("Could not load related products:", error.message);
    return [];
  }
  return data ?? [];
}

async function getRoutineProducts(productIds: number[], currentProductId: number): Promise<Product[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

  const ids = [...new Set(productIds)].filter((id) => Number.isSafeInteger(id) && id > 0 && id !== currentProductId).slice(0, 2);
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .in("id", ids)
    .in("status", ["active", "low_stock"])
    .returns<Product[]>();
  if (error) {
    console.error("Could not load routine products:", error.message);
    return [];
  }
  const productsById = new Map((data ?? []).map((item) => [item.id, item]));
  return ids.map((id) => productsById.get(id)).filter((item): item is Product => Boolean(item));
}

export const instant = false;

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const productId = parseProductId(slug);

  if (productId === null) {
    return { title: "Produit introuvable | Beautys Morocco" };
  }

  const product = await getProductById(productId);
  if (!product) {
    return {
      title: "Produit introuvable | Beautys Morocco",
      description: "Découvrez nos soins et cosmétiques authentiques au Maroc.",
    };
  }

  const brandPrefix =
    typeof product.brand === "string" && product.brand.trim()
      ? `${product.brand.trim()} — `
      : "";
  const title = `${brandPrefix}${product.name} (${product.price} DH) | Beautys.ma`;
  const description =
    product.short_description?.trim() ||
    product.description?.trim() ||
    `${brandPrefix}${product.name} disponible à ${product.price} DH sur Beautys.ma. Produits authentiques, livraison partout au Maroc et paiement à la livraison.`;
  const image = getMainImage(product);
  const productUrl = new URL(`/produit/${product.id}`, siteUrl).toString();

  return {
    title,
    description,
    alternates: { canonical: productUrl },
    openGraph: {
      type: "website",
      url: productUrl,
      siteName: "Beautys Morocco",
      locale: "fr_MA",
      title,
      description,
      images: [{ url: image, alt: product.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const productId = parseProductId(slug);

  if (productId === null) {
    notFound();
  }

  const product = await getProductById(productId);
  if (!product) {
    notFound();
  }

  const price = Number(product.price);
  if (!Number.isFinite(price) || price <= 0) {
    console.error("Product has invalid pricing data.", productId);
    throw new Error("Le prix du produit est invalide.");
  }

  const oldPrice = Number(product.old_price);
  const hasDiscount =
    Number.isFinite(oldPrice) && oldPrice > price;
  const categoryHref = getCategoryHref(product.category);
  const relatedProducts = await getRelatedProducts(product.id, product.category);
  const configuredRoutines = product.routines?.length
    ? product.routines
    : product.routine_steps?.length
      ? [{ title: "Complétez votre routine", description: "", productIds: product.routine_steps.slice(0, 2), discountPercent: 10 }]
      : [];
  const routineGroups = (await Promise.all(configuredRoutines.map(async (routine, routineIndex) => ({
    title: routine.title,
    description: routine.description,
    discountPercent: routine.discountPercent ?? 10,
    routineIndex,
    products: await getRoutineProducts(routine.productIds, product.id),
  })))).filter((routine) => routine.products.length > 0);
  const productImages = Array.isArray(product.images)
    ? product.images.filter(
        (image: unknown): image is string =>
          typeof image === "string" && image.length > 0,
      )
    : [];
  const productFormats = Array.isArray(product.formats) ? product.formats : [];
  const currentRoutineProduct: Product = {
    id: product.id,
    brand: product.brand,
    name: product.name,
    price,
    old_price: hasDiscount ? oldPrice : null,
    rating: product.rating,
    image_url: getMainImage(product),
    images: product.images,
    category: product.category,
    is_bestseller: product.is_bestseller,
    formats: productFormats,
    stock: product.stock,
    status: product.status,
  };
  if (
    typeof product.image_url === "string" &&
    product.image_url &&
    !productImages.includes(product.image_url)
  ) {
    productImages.unshift(product.image_url);
  }
  const mediaItems: GalleryMediaItem[] = productImages.map((url, index) => ({
    id: `img-${index}`,
    type: "image",
    url,
    alt: `${product.name} ${index + 1}`,
  }));
  productFormats.forEach((format) => {
    if (format.imageUrl && !mediaItems.some((item) => item.type === "image" && item.url === format.imageUrl)) {
      mediaItems.push({
        id: `format-${format.id}`,
        type: "image",
        url: format.imageUrl,
        alt: `${product.name} ${format.label}`,
      });
    }
  });
  if (product.video_url?.trim()) {
    mediaItems.splice(Math.min(2, mediaItems.length), 0, {
      id: "product-video",
      type: "video",
      url: product.video_url.trim(),
      posterUrl: productImages[0],
      alt: `${product.name} - vidéo`,
    });
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <nav
        aria-label="Fil d’Ariane"
        className="mb-6 flex flex-wrap items-center gap-2 text-xs text-zinc-400"
      >
        <Link href="/" className="transition hover:text-zinc-900">
          Accueil
        </Link>
        <span aria-hidden="true">/</span>
        {categoryHref && product.category && (
          <>
            <Link
              href={categoryHref}
              className="transition hover:text-zinc-900"
            >
              {product.category.split(" > ")[0]}
            </Link>
            <span aria-hidden="true">/</span>
          </>
        )}
        <span className="truncate font-medium text-zinc-800">{product.name}</span>
      </nav>

      <ProductImageSelectionProvider key={product.id} initialImageUrl={productImages[0] ?? null}>
      <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <ProductGallery items={mediaItems} productTitle={product.name} />
        </div>

        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-2">
            {product.brand && (
              <Link
                href={`/?brand=${encodeURIComponent(product.brand)}`}
                className="text-xs font-extrabold uppercase tracking-wider text-zinc-900 hover:underline"
              >
                {product.brand}
              </Link>
            )}
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-[22px] font-extrabold leading-snug text-zinc-950 sm:text-2xl">
                {product.name}
              </h1>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-1 text-xs">
              <Link href="#product-details" className="font-medium text-zinc-800 underline underline-offset-2 hover:text-zinc-950">
                Voir la description
              </Link>
              {typeof product.rating === "number" && (
                <div className="flex shrink-0 items-center gap-1.5">
                  <div className="flex text-black" aria-label={`Évaluation : ${product.rating} sur 5`}>
                    <Star size={14} fill="#000000" />
                  </div>
                  <span className="font-bold text-zinc-950">
                    {product.rating.toFixed(1)}/5
                  </span>
                  <Link href="#product-reviews-heading" className="text-zinc-600 underline hover:text-zinc-950">
                    Voir les avis
                  </Link>
                </div>
              )}
            </div>
          </div>

          {productFormats.length === 0 && <div className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-3">
              <p className="text-2xl font-extrabold text-[#9D2E6B]">
                {price.toFixed(2)} DH
              </p>
              {hasDiscount && (
                <p className="text-sm text-zinc-400 line-through">
                  {oldPrice.toFixed(2)} DH
                </p>
              )}
            </div>
            <p className="text-[11px] text-zinc-500">
              Paiement en espèces à la livraison disponible
            </p>
          </div>}

          {product.short_description?.trim() && (
            <p className="text-sm leading-relaxed text-zinc-600">
              {product.short_description.trim()}
            </p>
          )}

          {productFormats.length > 0 && (
            <ProductFormatPurchase
              product={{
                id: product.id,
                brand: product.brand,
                name: product.name,
                image_url: getMainImage(product),
                category: product.category,
                is_bestseller: product.is_bestseller === true,
              }}
              formats={productFormats}
            />
          )}

          <div className="flex items-center gap-3 rounded-xl border border-[#F1D3E0] bg-[#F8E7EE]/70 p-3.5 text-xs">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#9D2E6B]">
              <Sparkles size={17} />
            </span>
            <p className="leading-snug text-zinc-700">
              <strong className="text-zinc-900">Beautys.ma :</strong> Livraison
              partout au Maroc avec paiement à la livraison.
            </p>
          </div>

          <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 text-xs">
            <div className="flex items-start gap-3 p-3.5">
              <Truck size={17} className="mt-0.5 shrink-0 text-zinc-800" />
              <div>
                <p className="font-bold text-zinc-900">Livraison 24h-48h</p>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  Partout au Maroc
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3.5">
              <Banknote size={17} className="mt-0.5 shrink-0 text-zinc-800" />
              <div>
                <p className="font-bold text-zinc-900">
                  Paiement à la livraison
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  Payez en espèces à réception de votre commande
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3.5">
              <ShieldCheck
                size={17}
                className="mt-0.5 shrink-0 text-zinc-800"
              />
              <div>
                <p className="font-bold text-zinc-900">Produit authentique</p>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  Marques officielles garanties
                </p>
              </div>
            </div>
          </div>

          {productFormats.length === 0 && (
            <div className="flex items-center gap-2.5">
              <AddToCartButton
                product={{
                  id: product.id,
                  brand: product.brand,
                  name: product.name,
                  price,
                  image_url: getMainImage(product),
                  category: product.category,
                  is_bestseller: product.is_bestseller === true,
                }}
                fullWidth
                variant="product"
              />
              <ProductFavoriteButton productId={product.id} productName={product.name} />
            </div>
          )}

          {productFormats.length === 0 && <details className="rounded-xl border border-zinc-200 px-4">
            <summary className="cursor-pointer py-3 text-sm font-semibold text-zinc-900">
              Commander rapidement
            </summary>
            <div className="pb-4">
              <QuickOrderForm
                product={{
                  id: product.id,
                  title: product.name,
                  price,
                }}
              />
            </div>
          </details>}

          <div id="product-details">
            <ProductDetailsAccordion
              description={product.description ?? ""}
              brand={product.brand}
              category={product.category}
              sku={product.sku ?? null}
              stock={typeof product.stock === "number" ? product.stock : null}
              status={product.status ?? null}
              formats={product.formats ?? []}
              ingredients={product.ingredients ?? ""}
              precautionsUsage={product.precautions_usage ?? ""}
              usageTips={product.usage_tips ?? ""}
            />
          </div>
        </div>
      </section>
      </ProductImageSelectionProvider>

      <RoutineCompletion currentProduct={currentRoutineProduct} routines={routineGroups} />

      <ProductReviewSection productId={product.id} />

      {relatedProducts.length > 0 && (
        <section className="mt-14 space-y-4">
          <h2 className="text-lg font-bold text-zinc-900">Vous aimerez aussi</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {relatedProducts.map((relatedProduct) => (
              <ProductCard key={relatedProduct.id} product={relatedProduct} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
