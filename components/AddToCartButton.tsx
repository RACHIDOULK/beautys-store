"use client";

import { useEffect, useRef, useState } from "react";
import { useCart, type CartProduct } from "@/context/CartContext";

type AddToCartButtonProps = {
  product: CartProduct;
  fullWidth?: boolean;
};

export default function AddToCartButton({
  product,
  fullWidth = false,
}: AddToCartButtonProps) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    },
    [],
  );

  function handleAdd() {
    addToCart(product);
    setAdded(true);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setAdded(false);
      timeoutRef.current = null;
    }, 1400);
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      className={`${
        fullWidth ? "w-full py-3 text-sm" : "px-3 py-1.5 text-xs"
      } cursor-pointer rounded-full border font-medium transition ${
        added
          ? "border-[#C58F99] bg-[#C58F99] text-white"
          : "border-[#EAE6E1] bg-[#FAF8F6] text-[#1F1F1F] hover:border-[#1F1F1F] hover:bg-[#1F1F1F] hover:text-white"
      }`}
      aria-live="polite"
    >
      {added ? "Ajouté ✓" : "+ Panier"}
    </button>
  );
}
