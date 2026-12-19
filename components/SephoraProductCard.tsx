"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Star } from "lucide-react";
import AddToCartButton from "@/components/AddToCartButton";
import type { Product } from "@/components/ProductCard";

type SephoraProductCardProps = {
  product: Product;
  unitPriceText?: string;
  formatsText?: string;
  reviewsCount?: number;
  onToggleFavorite?: (productId: number, nextState: boolean) => void;
};

export default function SephoraProductCard({
  product,
  unitPriceText,
  formatsText,
  reviewsCount,
  onToggleFavorite,
}: SephoraProductCardProps) {
  const [favorite, setFavorite] = useState(false);
  const image =
    product.images?.find((candidate) => candidate.trim().length > 0) ??
    product.image_url;
  const rating = Math.min(5, Math.max(0, product.rating));
  const formattedPrice = `${product.price.toFixed(2).replace(".", ",")} DH`;
  const detailHref = `/produit/${product.id}`;

  const toggleFavorite = () => {
    const nextState = !favorite;
    setFavorite(nextState);
    onToggleFavorite?.(product.id, nextState);
  };

  return (
    <article className="group flex h-full flex-col justify-between rounded-xl border border-zinc-200 bg-white p-4 transition-colors hover:border-zinc-400">
      <div>
        <div className="relative mb-3 flex aspect-[4/5] w-full items-center justify-center rounded-lg bg-white p-3">
          <button
            type="button"
            onClick={toggleFavorite}
            aria-label={`${favorite ? "Retirer" : "Ajouter"} ${product.name} des favoris`}
            aria-pressed={favorite}
            className="absolute right-1 top-1 z-10 cursor-pointer p-1.5 text-zinc-900 transition-colors hover:text-[#9D2E6B]"
          >
            <Heart
              size={22}
              strokeWidth={2}
              fill={favorite ? "#111827" : "none"}
            />
          </button>

          <Link
            href={detailHref}
            className="relative flex h-full w-full items-center justify-center"
            aria-label={`Découvrir ${product.name}`}
          >
            <Image
              src={image}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 75vw, (max-width: 1024px) 35vw, 265px"
              unoptimized
              className="object-contain transition-transform duration-200 group-hover:scale-[1.03]"
            />
          </Link>
        </div>

        <div className="space-y-1">
          <p className="truncate text-xs font-extrabold uppercase tracking-wide text-zinc-950">
            {product.brand}
          </p>
          <Link
            href={detailHref}
            className="line-clamp-2 block min-h-10 text-sm leading-snug text-zinc-900 hover:underline"
          >
            {product.name}
          </Link>
        </div>

        <div className="mt-2.5 space-y-0.5">
          <p className="text-base font-extrabold text-zinc-950">{formattedPrice}</p>
          {unitPriceText && (
            <p className="text-xs text-zinc-500">{unitPriceText}</p>
          )}
        </div>

        <div className="mt-2 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-zinc-900">
            <div className="flex items-center gap-0.5" aria-label={`Note : ${rating} sur 5`}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={13}
                  strokeWidth={1.75}
                  fill={star <= Math.round(rating) ? "currentColor" : "none"}
                  aria-hidden="true"
                />
              ))}
            </div>
            <span className="font-medium text-zinc-800">{rating.toFixed(1)}</span>
            {typeof reviewsCount === "number" && (
              <span className="font-medium text-zinc-600">({reviewsCount} avis)</span>
            )}
          </div>
          {formatsText && <p className="text-xs text-zinc-900">{formatsText}</p>}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <Link
          href={detailHref}
          className="flex h-10 items-center justify-center rounded-lg border-[1.5px] border-zinc-950 bg-white text-xs font-bold text-zinc-950 transition-colors hover:bg-zinc-950 hover:text-white"
        >
          Découvrir
        </Link>
        <AddToCartButton
          fullWidth
          variant="discover"
          product={{
            id: product.id,
            brand: product.brand,
            name: product.name,
            price: product.price,
            image_url: image,
            category: product.category,
            is_bestseller: product.is_bestseller === true,
          }}
        />
      </div>
    </article>
  );
}
