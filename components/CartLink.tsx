"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";

export default function CartLink() {
  const { cartCount } = useCart();

  return (
    <Link href="/panier" className="flex flex-col items-center gap-1 text-[10px] font-medium uppercase tracking-wider hover:text-pink-600 transition relative">
      <ShoppingBag className="w-5 h-5" strokeWidth={1.5} />
      <span className="hidden md:block">Panier</span>
      {cartCount > 0 && (
        <span className="absolute -top-1.5 -right-2 bg-[#0c1f1c] text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
          {cartCount}
        </span>
      )}
    </Link>
  );
}
