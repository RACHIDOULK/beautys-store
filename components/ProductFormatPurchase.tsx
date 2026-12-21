"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import Image from "next/image";
import AddToCartButton from "@/components/AddToCartButton";
import ProductFavoriteButton from "@/components/ProductFavoriteButton";
import QuickOrderForm from "@/components/QuickOrderForm";
import type { ProductFormat } from "@/lib/product-formats";
import { useCart } from "@/context/CartContext";
import { useProductImageSelection } from "@/components/ProductImageSelectionContext";

type ProductFormatPurchaseProps = {
  product: {
    id: number;
    brand: string;
    name: string;
    image_url: string;
    category: string | null;
    is_bestseller: boolean;
  };
  formats: ProductFormat[];
};

export default function ProductFormatPurchase({ product, formats }: ProductFormatPurchaseProps) {
  const availableDefault = formats.find((format) => format.inStock) ?? formats[0];
  const [selectedId, setSelectedId] = useState(availableDefault?.id ?? "");
  const [menuOpen, setMenuOpen] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [stickyAdded, setStickyAdded] = useState(false);
  const formatSelectorRef = useRef<HTMLDivElement>(null);
  const { addToCart } = useCart();
  const imageSelection = useProductImageSelection();
  const selected = useMemo(
    () => formats.find((format) => format.id === selectedId) ?? availableDefault,
    [availableDefault, formats, selectedId],
  );
  const available = selected?.inStock === true;
  const setSelectedImageUrl = imageSelection?.setSelectedImageUrl;

  useEffect(() => {
    setSelectedImageUrl?.(selected?.imageUrl || product.image_url);
  }, [product.image_url, selected?.id, selected?.imageUrl, setSelectedImageUrl]);

  useEffect(() => {
    const handleScroll = () => setShowStickyBar(window.scrollY > 520);
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!stickyAdded) return;
    const timeoutId = window.setTimeout(() => setStickyAdded(false), 1400);
    return () => window.clearTimeout(timeoutId);
  }, [stickyAdded]);

  const addSelectedToCart = () => {
    if (!available || !selected) return;
    addToCart({
      ...product,
      price: selected.priceDh,
      formatId: selected.id,
      formatLabel: selected.label,
    });
    setStickyAdded(true);
  };

  const openStickyFormatSelector = () => {
    formatSelectorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    setMenuOpen(true);
  };

  return (
    <div className="space-y-3">
      <div ref={formatSelectorRef} id="product-format-selector" className="relative space-y-2 pt-1">
        <p className="text-xs font-bold text-zinc-950">Ce produit existe en plusieurs formats :</p>
        <button
          type="button"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className="flex h-14 w-full items-center justify-between rounded-lg border border-zinc-300 bg-white px-3.5 transition-colors hover:border-black"
        >
          <span className="flex min-w-0 items-center gap-3 text-left">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-zinc-50 p-0.5">
              <Image src={selected?.imageUrl || product.image_url} alt="" width={36} height={36} className="h-full w-full object-contain" unoptimized />
            </span>
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-xs">
              <span className="font-extrabold text-zinc-950">{selected?.label}</span>
              {typeof selected?.unitPriceDh === "number" && <span className="text-zinc-500">{selected.unitPriceDh.toFixed(2).replace(".", ",")} DH / {selected.label}</span>}
            </span>
          </span>
          <ChevronRight size={18} className={`shrink-0 text-zinc-800 transition-transform ${menuOpen ? "rotate-90" : ""}`} />
        </button>
        {menuOpen && (
          <div className="absolute left-0 right-0 top-full z-30 mt-1 divide-y divide-zinc-100 rounded-lg border border-zinc-200 bg-white shadow-lg">
            {formats.map((format) => {
              const active = selected?.id === format.id;
              return (
                <button
                  key={format.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(format.id);
                    imageSelection?.setSelectedImageUrl(format.imageUrl || product.image_url);
                    setMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left text-xs hover:bg-zinc-50 ${active ? "bg-zinc-50 font-semibold" : ""}`}
                >
                  <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                    <span className="font-extrabold text-zinc-950">{format.label}</span>
                    {typeof format.unitPriceDh === "number" && <span className="text-zinc-500">{format.unitPriceDh.toFixed(2).replace(".", ",")} DH / {format.label}</span>}
                    {!format.inStock && <span className="text-rose-700">(Rupture)</span>}
                  </span>
                  <span className="shrink-0 font-bold text-zinc-950">{format.priceDh.toFixed(2)} DH</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      {selected && (
        <div className="space-y-1 pt-1">
          <p className="text-[22px] font-extrabold text-[#B80028]">
            {selected.priceDh.toFixed(2)} DH
          </p>
          {typeof selected.unitPriceDh === "number" && (
            <p className="text-xs text-zinc-600">{selected.unitPriceDh.toFixed(2).replace(".", ",")} DH / {selected.label}</p>
          )}
        </div>
      )}
      {available && selected ? (
        <div className="flex items-center gap-2.5">
          <AddToCartButton
            fullWidth
            variant="product"
            product={{
              ...product,
              price: selected.priceDh,
              formatId: selected.id,
              formatLabel: selected.label,
            }}
          />
          <ProductFavoriteButton productId={product.id} productName={product.name} />
        </div>
      ) : (
        <p className="rounded-lg bg-zinc-100 px-4 py-3 text-center text-sm font-semibold text-zinc-500">
          Format momentanément indisponible
        </p>
      )}
      <details className="rounded-xl border border-zinc-200 px-4">
        <summary className="cursor-pointer py-3 text-sm font-semibold text-zinc-900">
          Commander rapidement
        </summary>
        <div className="pb-4">
          <QuickOrderForm
            product={{ id: product.id, title: product.name, price: selected?.priceDh ?? 0, formatId: selected?.id }}
          />
        </div>
      </details>
      <div
        aria-hidden={!showStickyBar}
        className={`fixed inset-x-0 bottom-0 z-50 border-t border-zinc-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_14px_rgba(0,0,0,0.08)] transition-all duration-300 ${showStickyBar ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0"}`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:h-[72px] sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-zinc-100 bg-zinc-50 p-0.5 sm:h-11 sm:w-11">
              <Image src={selected?.imageUrl || product.image_url} alt={product.name} width={44} height={44} className="h-full w-full object-contain" unoptimized />
            </span>
            <div className="hidden min-w-0 sm:block">
              <p className="truncate text-xs font-extrabold uppercase tracking-wide text-zinc-950">{product.brand}</p>
              <p className="hidden max-w-[280px] truncate text-xs text-zinc-700 lg:block lg:max-w-[380px]">{product.name}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3 sm:gap-5">
            <div className="hidden text-right md:block">
              <p className="text-sm font-extrabold leading-tight text-[#B80028]">{selected?.priceDh.toFixed(2)} DH</p>
              {typeof selected?.unitPriceDh === "number" && <p className="text-[11px] text-zinc-500">{selected.unitPriceDh.toFixed(2).replace(".", ",")} DH / {selected.label}</p>}
            </div>
            <button
              type="button"
              onClick={openStickyFormatSelector}
              className="hidden h-11 min-w-[180px] cursor-pointer items-center justify-between gap-3 rounded-lg border border-zinc-300 bg-white px-3.5 transition-colors hover:border-zinc-900 sm:flex"
            >
              <span className="flex min-w-0 items-baseline gap-2 text-xs">
                <span className="font-extrabold text-zinc-950">{selected?.label}</span>
                {typeof selected?.unitPriceDh === "number" && <span className="truncate text-zinc-500">{selected.unitPriceDh.toFixed(2).replace(".", ",")} DH / {selected.label}</span>}
              </span>
              <ChevronRight size={15} className="shrink-0 text-zinc-700" />
            </button>
            <button
              type="button"
              onClick={addSelectedToCart}
              disabled={!available}
              className="h-11 cursor-pointer whitespace-nowrap rounded-lg bg-black px-5 text-xs font-bold text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-400 sm:px-7 sm:text-sm"
            >
              {stickyAdded ? "✓ Ajouté" : "Ajouter au panier"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
