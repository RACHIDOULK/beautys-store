"use client";

import Link from "next/link";
import { Star, Heart, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";

type ProductCardProps = {
  id: number;
  brand: string;
  name: string;
  price: number;
  oldPrice?: number | null;
  image: string;
  rating: number;
  category: string | null;
  isBestseller: boolean;
  badge?: string | null;
};

export default function ProductCard({
  id,
  brand,
  name,
  price,
  oldPrice,
  image,
  rating,
  category,
  isBestseller,
  badge,
}: ProductCardProps) {
  const { addToCart } = useCart();
  const discountPercent =
    typeof oldPrice === "number" && oldPrice > price
      ? Math.round(((oldPrice - price) / oldPrice) * 100)
      : null;

  return (
    <div className="group relative bg-white border border-gray-100 rounded-lg p-3 hover:shadow-lg transition-shadow duration-300 flex flex-col h-full">
      <div className="absolute top-3 left-3 z-10 flex flex-col gap-1">
        {badge && (
          <span className="bg-black text-white text-[9px] font-bold px-2 py-0.5 uppercase tracking-wider">
            {badge}
          </span>
        )}
        {discountPercent !== null && (
          <span className="bg-red-600 text-white text-[9px] font-bold px-2 py-0.5 uppercase tracking-wider">
            -{discountPercent}%
          </span>
        )}
      </div>

      <button
        type="button"
        aria-label={`Ajouter ${name} aux favoris`}
        className="absolute top-3 right-3 z-10 text-gray-400 hover:text-black transition-colors"
      >
        <Heart className="w-5 h-5" strokeWidth={1.5} />
      </button>

      <Link
        href={`/product/${id}`}
        className="relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-gray-50 mb-4"
      >
        <img
          src={image}
          alt={name}
          className="object-contain h-full w-full p-2 group-hover:scale-105 transition-transform duration-500 mix-blend-multiply"
        />
      </Link>

      <div className="flex flex-1 flex-col text-center">
        <p className="text-[10px] font-bold text-gray-500 uppercase mb-1">{brand}</p>
        <Link href={`/product/${id}`}>
          <h3 className="text-xs font-medium text-gray-900 mb-1 line-clamp-2 hover:underline">{name}</h3>
        </Link>

        <div className="flex items-center justify-center gap-1 mb-2">
          <div className="flex">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className={`w-3 h-3 ${i < rating ? "fill-[#e5b35d] text-[#e5b35d]" : "fill-gray-200 text-gray-200"}`} />
            ))}
          </div>
          <span className="text-[10px] text-gray-500">({rating}.0)</span>
        </div>

        <div className="mt-auto pt-2 flex flex-col items-center justify-center gap-1">
          <span className="text-sm font-bold text-gray-900">{price} DH</span>
          {oldPrice && <span className="text-xs text-gray-400 line-through">{oldPrice} DH</span>}
        </div>

        <div className="mt-3 flex gap-2">
          <Link
            href={`/product/${id}`}
            className="flex-1 border border-gray-900 text-gray-900 text-xs font-bold py-2 rounded-full hover:bg-gray-900 hover:text-white transition-colors duration-300"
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
            className="border border-gray-900 px-3 rounded-full hover:bg-gray-900 hover:text-white transition-colors duration-300"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}