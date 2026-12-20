"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";

const FAVORITES_KEY = "beautys:favorite-products";

export default function ProductFavoriteButton({
  productId,
  productName,
}: {
  productId: number;
  productName: string;
}) {
  const [favorite, setFavorite] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        const stored: unknown = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "[]");
        setFavorite(Array.isArray(stored) && stored.includes(productId));
      } catch {
        setFavorite(false);
      }
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [productId]);

  const toggleFavorite = () => {
    let stored: number[] = [];
    try {
      const value: unknown = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "[]");
      if (Array.isArray(value)) {
        stored = value.filter((id): id is number => Number.isSafeInteger(id));
      }
    } catch {
      stored = [];
    }

    const nextFavorite = !stored.includes(productId);
    const next = nextFavorite
      ? [...stored, productId]
      : stored.filter((id) => id !== productId);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    setFavorite(nextFavorite);
  };

  return (
    <button
      type="button"
      onClick={toggleFavorite}
      aria-label={`${favorite ? "Retirer" : "Ajouter"} ${productName} des favoris`}
      aria-pressed={favorite}
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-200 text-zinc-800 transition-colors hover:border-[#9D2E6B] hover:text-[#9D2E6B]"
    >
      <Heart size={19} fill={favorite ? "currentColor" : "none"} />
    </button>
  );
}
