import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Star, ShieldCheck, Truck, RotateCcw } from "lucide-react";
import AddToCartButton from "@/components/AddToCartButton";
import QuickOrderForm from "@/components/QuickOrderForm";
import { supabase } from "@/lib/supabase";

const categorySlugs: Record<string, string> = {
  Soin: "soin",
  Maquillage: "maquillage",
  Cheveux: "cheveux",
  Parfums: "parfums",
};

export const instant = false;

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const productId = Number(slug);

  if (!Number.isSafeInteger(productId) || productId <= 0) {
    notFound();
  }

  const { data: product, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", productId)
    .maybeSingle();

  if (error) {
    console.error("Could not load product details:", error.message);
    throw new Error("Impossible de charger les détails du produit.");
  }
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
        <div className="relative aspect-square overflow-hidden rounded-2xl border border-[#EAE6E1] bg-[#FAF8F6]">
          {typeof product.image_url === "string" && product.image_url ? (
            <Image
              src={product.image_url}
              alt={product.name}
              className="h-full w-full object-contain p-8"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              unoptimized
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-[#8C857E]">
              Image indisponible
            </div>
          )}
        </div>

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
