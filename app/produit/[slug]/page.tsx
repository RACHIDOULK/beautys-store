import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Star, ShieldCheck, Truck, RotateCcw } from "lucide-react";
import AddToCartButton from "@/components/AddToCartButton";
import ProductImageGallery from "@/components/ProductImageGallery";
import QuickOrderForm from "@/components/QuickOrderForm";
import { supabase } from "@/lib/supabase";

const categorySlugs: Record<string, string> = {
  Soin: "soin",
  Maquillage: "maquillage",
  Cheveux: "cheveux",
  Parfums: "parfums",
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
  category: string | null;
  description: string | null;
  is_bestseller: boolean;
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
  const categorySlug =
    typeof product.category === "string"
      ? categorySlugs[product.category]
      : undefined;
  const productImages = Array.isArray(product.images)
    ? product.images.filter(
        (image: unknown): image is string =>
          typeof image === "string" && image.length > 0,
      )
    : [];
  if (
    typeof product.image_url === "string" &&
    product.image_url &&
    !productImages.includes(product.image_url)
  ) {
    productImages.unshift(product.image_url);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav
        aria-label="Fil d’Ariane"
        className="mb-8 flex flex-wrap items-center gap-2 text-xs text-[#8C857E]"
      >
        <Link href="/" className="transition hover:text-[#1F1F1F]">
          Accueil
        </Link>
        <span aria-hidden="true">/</span>
        {categorySlug && typeof product.category === "string" && (
          <>
            <Link
              href={`/categorie/${categorySlug}`}
              className="transition hover:text-[#1F1F1F]"
            >
              {product.category}
            </Link>
            <span aria-hidden="true">/</span>
          </>
        )}
        <span className="text-[#1F1F1F]">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2 lg:gap-14">
        <ProductImageGallery images={productImages} alt={product.name} />

        <div className="space-y-6">
          <div>
            {typeof product.brand === "string" && (
              <Link
                href={`/?brand=${encodeURIComponent(product.brand)}`}
                className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C58F99] hover:underline"
              >
                {product.brand}
              </Link>
            )}
            <h1 className="mt-2 text-2xl font-normal leading-snug text-[#1F1F1F] sm:text-3xl">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-2xl font-semibold text-[#1F1F1F]">
                {price.toFixed(2)} DH
              </span>
              {hasDiscount && (
                <span className="text-sm text-[#9E9790] line-through">
                  {oldPrice.toFixed(2)} DH
                </span>
              )}
              <span className="ml-auto rounded-full bg-emerald-50 px-2.5 py-1 text-xs text-emerald-700">
                100% Authentique
              </span>
            </div>
          </div>

          {typeof product.rating === "number" && (
            <div className="flex items-center gap-2">
              <div
                className="flex"
                aria-label={`Évaluation : ${product.rating} sur 5`}
              >
                {[...Array(5)].map((_, index) => (
                  <Star
                    key={index}
                    className={`h-4 w-4 ${
                      index < product.rating
                        ? "fill-[#e5b35d] text-[#e5b35d]"
                        : "fill-gray-200 text-gray-200"
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <span className="text-sm text-[#8C857E]">
                ({product.rating}.0)
              </span>
            </div>
          )}

          <p className="border-y border-[#EAE6E1] py-6 text-sm leading-relaxed text-[#5A544E]">
            {typeof product.description === "string" && product.description
              ? product.description
              : "Aucune description disponible pour ce produit."}
          </p>

          <AddToCartButton
            product={{
              id: product.id,
              brand: product.brand,
              name: product.name,
              price,
              image_url: product.image_url,
              category: product.category,
              is_bestseller: product.is_bestseller === true,
            }}
            fullWidth
          />

          <QuickOrderForm
            product={{
              id: product.id,
              title: product.name,
              price,
            }}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-lg bg-[#FAF8F6] p-3 text-sm text-[#4A4A4A]">
              <ShieldCheck className="h-5 w-5 text-[#C58F99]" />
              <span>Produit authentique</span>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-[#FAF8F6] p-3 text-sm text-[#4A4A4A]">
              <Truck className="h-5 w-5 text-[#C58F99]" />
              <span>Livraison partout au Maroc</span>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-[#FAF8F6] p-3 text-sm text-[#4A4A4A]">
              <RotateCcw className="h-5 w-5 text-[#C58F99]" />
              <span>Paiement à la livraison</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
