"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Star } from "lucide-react";
import AddToCartButton from "@/components/AddToCartButton";
import ProductFavoriteButton from "@/components/ProductFavoriteButton";
import type { Product } from "@/components/ProductCard";
import type { ProductRoutine } from "@/lib/product-routines";

type RoutineGroup = Pick<ProductRoutine, "title" | "description"> & { products: Product[] };

function RoutineStepCard({ product, index }: { product: Product; index: number }) {
  const formats = product.formats ?? [];
  const firstFormat = formats.find((format) => format.inStock) ?? formats[0];
  const [selectedId, setSelectedId] = useState(firstFormat?.id ?? "");
  const selectedFormat = formats.find((format) => format.id === selectedId) ?? firstFormat;
  const productAvailable = product.status !== "draft" && product.status !== "out_of_stock" && product.stock !== 0;
  const available = productAvailable && (selectedFormat ? selectedFormat.inStock : true);
  const image = selectedFormat?.imageUrl || product.images?.[0] || product.image_url;
  const price = selectedFormat?.priceDh ?? product.price;

  return (
    <article className="min-w-0">
      <h3 className="mb-2 text-center text-lg font-medium text-zinc-900">Étape {index + 1}</h3>
      <div className="relative flex h-56 items-center justify-center bg-white p-3 sm:h-64">
        <Link href={`/produit/${product.id}`} className="relative flex h-full w-full items-center justify-center">
          <Image src={image} alt={product.name} width={360} height={360} className="max-h-full max-w-full object-contain" unoptimized />
        </Link>
        <span className="absolute right-3 top-3 z-10 rounded-full bg-white/95 p-1 shadow-sm">
          <ProductFavoriteButton productId={product.id} productName={product.name} />
        </span>
      </div>
      <div className="mt-2 pt-2">
        <Link href={`/produit/${product.id}`} className="line-clamp-2 min-h-10 text-xs font-bold uppercase leading-snug text-zinc-900 hover:underline">
          {product.name}
        </Link>
        <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{product.brand}</p>
        <div className="mt-2 flex items-center gap-1 text-sky-600" aria-label={`Note : ${product.rating} sur 5`}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Star key={star} size={19} fill={star <= Math.round(product.rating) ? "currentColor" : "none"} />
          ))}
          <span className="ml-1 text-[11px] text-zinc-600">{product.rating.toFixed(1)}</span>
        </div>
        {formats.length > 1 ? (
          <label className="mt-3 block text-[11px] text-zinc-600">
            Sélectionner une contenance
            <select value={selectedFormat?.id ?? ""} onChange={(event) => setSelectedId(event.target.value)} className="mt-1 h-11 w-full border border-zinc-400 bg-white px-3 text-sm font-semibold text-zinc-900">
              {formats.map((format) => <option key={format.id} value={format.id} disabled={!format.inStock}>{format.label} — {format.priceDh.toFixed(2)} DH</option>)}
            </select>
          </label>
        ) : (
          <p className="mt-3 h-11 text-[11px] text-zinc-500">
            {firstFormat ? "Une contenance disponible" : ""}
            {firstFormat && <span className="mt-1 block text-sm font-semibold text-zinc-900">{firstFormat.label}</span>}
          </p>
        )}
        {available ? (
          <AddToCartButton
            fullWidth
            variant="product"
            product={{
              id: product.id,
              brand: product.brand,
              name: product.name,
              price,
              image_url: image,
              category: product.category,
              is_bestseller: product.is_bestseller === true,
              ...(selectedFormat ? { formatId: selectedFormat.id, formatLabel: selectedFormat.label } : {}),
            }}
          />
        ) : (
          <p className="flex h-12 items-center justify-center rounded-lg bg-zinc-100 text-xs font-semibold text-zinc-500">Rupture de stock</p>
        )}
        {typeof selectedFormat?.unitPriceDh === "number" && <p className="mt-2 text-center text-[11px] text-zinc-500">({selectedFormat.unitPriceDh.toFixed(2)} DH / {selectedFormat.label})</p>}
      </div>
    </article>
  );
}

export default function RoutineCompletion({ currentProduct, routines }: { currentProduct: Product; routines: RoutineGroup[] }) {
  if (routines.length === 0) return null;
  return (
    <section className="mt-14 space-y-10" aria-labelledby="routine-completion-heading">
      <h2 id="routine-completion-heading" className="text-xl font-medium uppercase tracking-wide text-zinc-900 sm:text-2xl">Nos routines beauté</h2>
      {routines.map((routine, routineIndex) => {
        const steps = [currentProduct, ...routine.products.slice(0, 2)];
        return (
          <div key={`${routine.title}-${routineIndex}`} className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-zinc-900">{routine.title || `Routine ${routineIndex + 1}`}</h3>
              {routine.description && <p className="mt-1 max-w-3xl text-sm leading-relaxed text-zinc-600">{routine.description}</p>}
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
              {steps.map((product, index) => <RoutineStepCard key={product.id} product={product} index={index} />)}
            </div>
          </div>
        );
      })}
    </section>
  );
}
