"use client";

import Image from "next/image";
import Link from "next/link";
import { Star, Heart, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";

export interface Product {
  id: number;
  brand: string;
  name: string;
  price: number;
  old_price: number | null;
  rating: number;
  image_url: string;
  category: string | null;
  is_bestseller?: boolean;
  description?: string | null;
}

type ProductCardProps = {
  product: Product;
  badge?: string | null;
};

export default function ProductCard({
  product,
  badge,
}: ProductCardProps) {
  const {
    id,
    brand,
    name,
    price,
    old_price: oldPrice,
    image_url: image,
    rating,
    category,
  } = product;
  const isBestseller = product.is_bestseller === true;
  const displayBadge =
    badge ?? (isBestseller ? "BEAUTY5 -5%" : category);
  const { addToCart } = useCart();
  const discountPercent =
    typeof oldPrice === "number" && oldPrice > price
      ? Math.round(((oldPrice - price) / oldPrice) * 100)
      : null;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#F0ECE6] bg-white transition-all duration-200 hover:border-[#D8C3C8] hover:shadow-sm">
      <div className="relative">
        <div className="absolute left-3 top-3 z-10 flex flex-col gap-1">
          {displayBadge && (
            <span className="rounded-full bg-[#1F1F1F] px-2.5 py-0.5 text-[10px] font-medium text-white">
              {displayBadge}
            </span>
          )}
        </div>
        {discountPercent !== null && (
          <span className="absolute left-3 top-3 z-10 mt-7 rounded-full bg-[#C58F99] px-2.5 py-0.5 text-[11px] font-medium text-white">
            -{discountPercent}%
          </span>
        )}

        <button
          type="button"
          aria-label={`Ajouter ${name} aux favoris`}
          className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-1.5 text-[#8C857E] transition-colors hover:text-[#C58F99]"
        >
          <Heart className="h-5 w-5" strokeWidth={1.5} />
        </button>

        <Link
          href={`/produit/${id}`}
          className="relative block aspect-square overflow-hidden bg-[#FAF8F6]"
        >
          <Image
            src={image}
            alt={name}
            className="h-full w-full object-contain p-3 transition-transform duration-300 group-hover:scale-105"
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            unoptimized
          />
        </Link>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <Link
            href={`/?brand=${encodeURIComponent(brand)}`}
            className="text-[11px] font-medium uppercase tracking-wider text-[#8C857E] transition hover:text-[#1F1F1F]"
          >
            {brand}
          </Link>
          <Link href={`/produit/${id}`}>
            <h3 className="mt-1 line-clamp-2 text-sm font-medium text-[#1F1F1F] transition group-hover:text-[#C58F99]">
              {name}
            </h3>
          </Link>

          <div className="mt-2 flex items-center gap-1">
            <div className="flex" aria-label={`Évaluation : ${rating} sur 5`}>
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`h-3 w-3 ${
                    i < rating
                      ? "fill-[#e5b35d] text-[#e5b35d]"
                      : "fill-gray-200 text-gray-200"
                  }`}
                  aria-hidden="true"
                />
              ))}
            </div>
            <span className="text-[10px] text-[#8C857E]">({rating}.0)</span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#F7F4F0] pt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold text-[#1F1F1F]">
              {price} DH
            </span>
            {discountPercent !== null && (
              <span className="text-xs text-[#9E9790] line-through">
                {oldPrice} DH
              </span>
            )}
          </div>

          <div className="flex gap-2">
            <Link
              href={`/produit/${id}`}
              className="rounded-full border border-[#EAE6E1] bg-[#FAF8F6] px-3 py-1.5 text-xs font-medium text-[#1F1F1F] transition hover:bg-[#1F1F1F] hover:text-white"
            >
              Découvrir
            </Link>
            <button
              type="button"
              aria-label={`Ajouter ${name} au panier`}
              onClick={() =>
                addToCart({
                  id,
                  brand,
                  name,
                  price,
                  image_url: image,
                  category,
                  is_bestseller: isBestseller,
                })
              }
              className="rounded-full border border-[#EAE6E1] p-2 text-[#1F1F1F] transition hover:bg-[#1F1F1F] hover:text-white"
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}