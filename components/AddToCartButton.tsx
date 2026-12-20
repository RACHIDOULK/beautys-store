"use client";

import { useEffect, useRef, useState } from "react";
import { useCart, type CartProduct } from "@/context/CartContext";

type AddToCartButtonProps = {
  product: CartProduct;
  fullWidth?: boolean;
  variant?: "default" | "discover" | "product";
};

export default function AddToCartButton({
  product,
  fullWidth = false,
  variant = "default",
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

  const discoverStyle =
    "flex h-10 w-full items-center justify-center rounded-lg border-[1.5px] border-zinc-950 bg-white text-xs font-bold text-zinc-950 transition-colors hover:bg-zinc-950 hover:text-white";
  const productStyle =
    "flex h-12 w-full items-center justify-center rounded-lg bg-black text-sm font-bold text-white transition-colors hover:bg-zinc-800";
  const defaultStyle = `${
    fullWidth ? "w-full py-3 text-sm" : "px-3 py-1.5 text-xs"
  } cursor-pointer rounded-full border font-medium transition`;
  const stateStyle = added
    ? variant === "discover"
      ? "border-[#C58F99] bg-[#C58F99] text-white hover:border-[#C58F99] hover:bg-[#C58F99] hover:text-white"
      : variant === "product"
        ? "bg-zinc-700 text-white"
        : "border-[#C58F99] bg-[#C58F99] text-white"
    : variant === "discover"
      ? ""
      : variant === "product"
        ? ""
      : "border-[#EAE6E1] bg-[#FAF8F6] text-[#1F1F1F] hover:border-[#1F1F1F] hover:bg-[#1F1F1F] hover:text-white";

  return (
    <button
      type="button"
      onClick={handleAdd}
      className={`${variant === "discover" ? discoverStyle : variant === "product" ? productStyle : defaultStyle} cursor-pointer ${stateStyle}`}
      aria-live="polite"
    >
      {added ? "Ajouté ✓" : "+ Panier"}
    </button>
  );
}
