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
};

export default function ProductCard({ id, brand, name, price, oldPrice, image, rating }: ProductCardProps) {
  const { addToCart } = useCart();

  return (
    <div className="group relative bg-white rounded-xl p-3 border border-gray-100 hover:shadow-xl transition-all duration-300 flex flex-col h-full">
      {oldPrice && (
        <span className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-sm z-10">
          PROMO
        </span>
      )}

      <button
        type="button"
        aria-label={`Ajouter ${name} aux favoris`}
        className="absolute top-2 right-2 bg-white/80 p-2 rounded-full shadow-sm hover:text-pink-600 z-10 opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <Heart className="w-4 h-4" />
      </button>

      <Link href={`/product/${id}`} className="block relative aspect-square bg-gray-50 rounded-lg mb-4 overflow-hidden flex items-center justify-center">
        <img src={image} alt={name} className="object-contain h-full w-full p-4 group-hover:scale-105 transition-transform duration-500" />
      </Link>

      <div className="flex-1 flex flex-col px-1">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{brand}</p>
        <Link href={`/product/${id}`}>
          <h3 className="text-sm font-medium text-gray-900 mb-1 line-clamp-2 hover:text-pink-600 transition">{name}</h3>
        </Link>

        <div className="flex items-center gap-1 mb-2">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className={`w-3 h-3 ${i < rating ? "fill-yellow-400 text-yellow-400" : "fill-gray-200 text-gray-200"}`} />
          ))}
          <span className="text-[10px] text-gray-400 ml-1">({rating}.0)</span>
        </div>

        <div className="mt-auto flex items-end gap-2 mb-3">
          <span className="text-lg font-bold text-gray-900">{price} DH</span>
          {oldPrice && <span className="text-xs text-gray-400 line-through mb-1">{oldPrice} DH</span>}
        </div>

        <button
          type="button"
          onClick={() => addToCart({ id, brand, name, price, image_url: image })}
          className="w-full bg-black text-white text-xs font-bold py-2.5 rounded-md hover:bg-pink-600 transition-colors duration-300 flex items-center justify-center gap-2"
        >
          <ShoppingBag className="w-3 h-3" />
          Ajouter au panier
        </button>
      </div>
    </div>
  );
}