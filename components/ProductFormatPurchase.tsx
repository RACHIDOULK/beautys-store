"use client";

import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import Image from "next/image";
import AddToCartButton from "@/components/AddToCartButton";
import ProductFavoriteButton from "@/components/ProductFavoriteButton";
import QuickOrderForm from "@/components/QuickOrderForm";
import type { ProductFormat } from "@/lib/product-formats";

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
  const selected = useMemo(
    () => formats.find((format) => format.id === selectedId) ?? availableDefault,
    [availableDefault, formats, selectedId],
  );
  const available = selected?.inStock === true;

  return (
    <div className="space-y-3">
      <div className="relative space-y-2 pt-1">
        <p className="text-xs font-bold text-zinc-950">Ce produit existe en plusieurs formats :</p>
        <button
          type="button"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className="flex h-14 w-full items-center justify-between rounded-lg border border-zinc-300 bg-white px-3.5 transition-colors hover:border-black"
        >
          <span className="flex min-w-0 items-center gap-3 text-left">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-zinc-50 p-0.5">
              <Image src={product.image_url} alt="" width={36} height={36} className="h-full w-full object-contain" unoptimized />
            </span>
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-xs">
              <span className="font-extrabold text-zinc-950">{selected?.label}</span>
              {typeof selected?.unitPriceDh === "number" && <span className="text-zinc-500">{selected.unitPriceDh.toFixed(2).replace(".", ",")} DH / 100ml</span>}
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
                  onClick={() => { setSelectedId(format.id); setMenuOpen(false); }}
                  className={`flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left text-xs hover:bg-zinc-50 ${active ? "bg-zinc-50 font-semibold" : ""}`}
                >
                  <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                    <span className="font-extrabold text-zinc-950">{format.label}</span>
                    {typeof format.unitPriceDh === "number" && <span className="text-zinc-500">{format.unitPriceDh.toFixed(2).replace(".", ",")} DH / 100ml</span>}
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
            <p className="text-xs text-zinc-600">{selected.unitPriceDh.toFixed(2).replace(".", ",")} DH / 100ml</p>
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
    </div>
  );
}
