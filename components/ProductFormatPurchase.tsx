"use client";

import { useMemo, useState } from "react";
import AddToCartButton from "@/components/AddToCartButton";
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
  const selected = useMemo(
    () => formats.find((format) => format.id === selectedId) ?? availableDefault,
    [availableDefault, formats, selectedId],
  );
  const available = selected?.inStock === true;

  return (
    <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-4">
      <label className="block text-xs font-semibold text-zinc-800">
        Choisir un format
        <select
          value={selected?.id ?? ""}
          onChange={(event) => setSelectedId(event.target.value)}
          className="mt-2 h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm"
        >
          {formats.map((format) => (
            <option key={format.id} value={format.id}>
              {format.label}{format.sizeNote ? ` · ${format.sizeNote}` : ""} — {format.priceDh.toFixed(2)} DH{format.inStock ? "" : " (Rupture)"}
            </option>
          ))}
        </select>
      </label>
      {selected && (
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-2xl font-extrabold text-[#9D2E6B]">
            {selected.priceDh.toFixed(2)} DH
          </p>
          {typeof selected.unitPriceDh === "number" && (
            <p className="text-xs text-zinc-500">{selected.unitPriceDh.toFixed(2)} DH / 100 ml</p>
          )}
        </div>
      )}
      {available && selected ? (
        <AddToCartButton
          fullWidth
          product={{
            ...product,
            price: selected.priceDh,
            formatId: selected.id,
            formatLabel: selected.label,
          }}
        />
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
