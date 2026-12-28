"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Star } from "lucide-react";
import AddToCartButton from "@/components/AddToCartButton";
import ProductFavoriteButton from "@/components/ProductFavoriteButton";
import type { Product } from "@/components/ProductCard";
import type { ProductRoutine } from "@/lib/product-routines";
import { useCart } from "@/context/CartContext";

type RoutineGroup = Pick<ProductRoutine, "title" | "description" | "discountPercent"> & {
  routineIndex: number;
  products: Product[];
};

function defaultFormat(product: Product) {
  const formats = product.formats ?? [];
  return formats.find((format) => format.inStock) ?? formats[0];
}

function RoutineStepCard({ product, index }: { product: Product; index: number }) {
  const formats = product.formats ?? [];
  const firstFormat = defaultFormat(product);
  const [selectedId, setSelectedId] = useState(firstFormat?.id ?? "");
  const selectedFormat = formats.find((format) => format.id === selectedId) ?? firstFormat;
  const productAvailable = product.status !== "draft" && product.status !== "out_of_stock" && product.stock !== 0;
  const available = productAvailable && (selectedFormat ? selectedFormat.inStock : true);
  const image = selectedFormat?.imageUrl || product.images?.[0] || product.image_url;
  const price = selectedFormat?.priceDh ?? product.price;

  return (
    <article className="min-w-0">
      <p className="mb-2 text-center text-sm font-medium text-zinc-900">Étape {index + 1}</p>
      <div className="relative flex h-48 items-center justify-center bg-white p-3 sm:h-56">
        <Link href={`/produit/${product.id}`} className="relative flex h-full w-full items-center justify-center">
          <Image src={image} alt={product.name} width={360} height={360} className="max-h-full max-w-full object-contain" unoptimized />
        </Link>
        <span className="absolute right-2 top-2 z-10 rounded-full bg-white/95 p-1 shadow-sm">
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
            <Star key={star} size={17} fill={star <= Math.round(product.rating) ? "currentColor" : "none"} />
          ))}
          <span className="ml-1 text-[11px] text-zinc-600">{product.rating.toFixed(1)}</span>
        </div>
        {formats.length > 1 ? (
          <label className="mt-3 block text-[11px] text-zinc-600">
            Sélectionner une contenance
            <select value={selectedFormat?.id ?? ""} onChange={(event) => setSelectedId(event.target.value)} className="mt-1 h-10 w-full border border-zinc-300 bg-white px-2 text-xs font-semibold text-zinc-900">
              {formats.map((format) => <option key={format.id} value={format.id} disabled={!format.inStock}>{format.label} — {format.priceDh.toFixed(2)} DH</option>)}
            </select>
          </label>
        ) : (
          <p className="mt-3 h-10 text-[11px] text-zinc-500">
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
          <p className="flex h-11 items-center justify-center rounded-lg bg-zinc-100 text-xs font-semibold text-zinc-500">Rupture de stock</p>
        )}
      </div>
    </article>
  );
}

export default function RoutineCompletion({ currentProduct, routines }: { currentProduct: Product; routines: RoutineGroup[] }) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const { addToCart } = useCart();
  if (routines.length === 0) return null;

  const addRoutine = (routine: RoutineGroup) => {
    const products = [currentProduct, ...routine.products.slice(0, 2)];
    const cartProducts = products.map((product) => {
      const format = defaultFormat(product);
      const available = product.status !== "draft" && product.status !== "out_of_stock" && product.stock !== 0 && (!format || format.inStock);
      if (!available) return null;
      return {
        id: product.id,
        brand: product.brand,
        name: product.name,
        price: format?.priceDh ?? product.price,
        image_url: format?.imageUrl || product.images?.[0] || product.image_url,
        category: product.category,
        is_bestseller: product.is_bestseller === true,
        ...(format ? { formatId: format.id, formatLabel: format.label } : {}),
      };
    });
    if (cartProducts.some((item) => item === null)) return;
    for (const product of cartProducts) {
      if (!product) continue;
      addToCart({
        ...product,
        routineOwnerId: currentProduct.id,
        routineIndex: routine.routineIndex,
        routineBundleSize: cartProducts.length,
        routineDiscountPercent: routine.discountPercent,
      });
    }
  };

  return (
    <section className="mt-14 space-y-5" aria-labelledby="routine-completion-heading">
      <div className="flex items-center justify-between gap-4">
        <h2 id="routine-completion-heading" className="text-xl font-medium tracking-wide text-zinc-900 sm:text-2xl">Trouvez votre routine idéale</h2>
        <div className="flex shrink-0 gap-2">
          <button type="button" aria-label="Routine précédente" onClick={() => carouselRef.current?.scrollBy({ left: -(carouselRef.current?.clientWidth ?? 0), behavior: "smooth" })} className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-300 text-zinc-800 hover:bg-zinc-100"><ChevronLeft size={18} /></button>
          <button type="button" aria-label="Routine suivante" onClick={() => carouselRef.current?.scrollBy({ left: carouselRef.current?.clientWidth ?? 0, behavior: "smooth" })} className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-300 text-zinc-800 hover:bg-zinc-100"><ChevronRight size={18} /></button>
        </div>
      </div>
      <div ref={carouselRef} className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-3">
        {routines.map((routine, routineIndex) => {
          const steps = [currentProduct, ...routine.products.slice(0, 2)];
          const total = steps.reduce((sum, product) => sum + (defaultFormat(product)?.priceDh ?? product.price), 0);
          const discountedTotal = total * (1 - routine.discountPercent / 100);
          const available = steps.every((product) => {
            const format = defaultFormat(product);
            return product.status !== "draft" && product.status !== "out_of_stock" && product.stock !== 0 && (!format || format.inStock);
          });
          return (
            <article key={`${routine.title}-${routineIndex}`} className="min-w-full snap-start rounded-xl border border-zinc-200 bg-white p-4 sm:p-6">
              <h3 className="text-lg font-semibold text-zinc-900">{routine.title || `Routine ${routineIndex + 1}`}</h3>
              {routine.description && <p className="mt-1 max-w-3xl text-sm leading-relaxed text-zinc-600">{routine.description}</p>}
              <div className="mt-5 flex items-stretch gap-2 overflow-x-auto pb-2 sm:gap-3">
                {steps.map((product, index) => (
                  <div key={`${product.id}-${index}`} className="flex min-w-[220px] flex-1 items-stretch gap-2 sm:min-w-0 sm:gap-3">
                    <div className="min-w-0 flex-1"><RoutineStepCard product={product} index={index} /></div>
                    {index < steps.length - 1 && <span aria-hidden="true" className="flex shrink-0 items-center text-zinc-400"><Plus size={22} strokeWidth={1.5} /></span>}
                  </div>
                ))}
              </div>
              <div className="mt-5 flex flex-col items-start justify-between gap-3 border-t border-zinc-100 pt-4 sm:flex-row sm:items-center">
                <p className="text-sm text-zinc-600">Prix de la routine : <span className="ml-1 font-semibold text-zinc-400 line-through">{total.toFixed(2)} DH</span> <span className="ml-1 text-lg font-bold text-zinc-950">{discountedTotal.toFixed(2)} DH</span> <span className="ml-1 rounded-full bg-rose-50 px-2 py-1 text-xs font-bold text-rose-700">-{routine.discountPercent}%</span></p>
                <button type="button" disabled={!available} onClick={() => addRoutine(routine)} className="rounded-lg bg-zinc-950 px-5 py-3 text-sm font-bold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300">Ajouter la routine complète</button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
