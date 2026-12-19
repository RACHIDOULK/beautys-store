"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import ProductCard, { type Product } from "@/components/ProductCard";
import type { BrandOption } from "@/lib/brand-utils";
import styles from "./BrandsAndIconsSlider.module.css";

type BrandsAndIconsSliderProps = {
  products: Product[];
  brands: BrandOption[];
  sectionTitle?: string;
};

const OFFICIAL_BRAND_LOGOS: Record<string, string> = {
  cerave:
    "https://www.cerave.com/-/media/project/loreal/brand-sites/cerave/shared/baseline/cerave-logo-top.svg?rev=-1&w=0&hash=41C378B722C95406A0BEFDC141405349",
  "beautys-morocco": "https://beautys.ma/logo.png",
};

function BrandChip({
  brand,
  decorative = false,
}: {
  brand: BrandOption;
  decorative?: boolean;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const logoUrl = OFFICIAL_BRAND_LOGOS[brand.slug];

  return (
    <Link
      href={`/marques/${brand.slug}`}
      title={brand.name}
      tabIndex={decorative ? -1 : undefined}
      aria-hidden={decorative || undefined}
      className="flex h-10 min-w-24 shrink-0 items-center justify-center opacity-75 transition-opacity hover:opacity-100"
    >
      {logoUrl && !imageFailed ? (
        <Image
          src={logoUrl}
          alt={brand.name}
          width={150}
          height={48}
          unoptimized
          onError={() => setImageFailed(true)}
          className="max-h-7 w-auto object-contain grayscale transition-all hover:grayscale-0"
        />
      ) : (
        <span className="whitespace-nowrap text-xs font-bold uppercase tracking-[0.12em] text-zinc-700 hover:text-zinc-950 sm:text-[13px]">
          {brand.name}
        </span>
      )}
    </Link>
  );
}

export default function BrandsAndIconsSlider({
  brands,
  products,
  sectionTitle = "Hottest Icons In Your Area",
}: BrandsAndIconsSliderProps) {
  const brandsTrack = useRef<HTMLDivElement>(null);
  const productsTrack = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  if (brands.length === 0 && products.length === 0) return null;

  const scroll = (track: HTMLDivElement | null, direction: -1 | 1) => {
    if (!track) return;
    track.scrollBy({ left: direction * Math.max(track.clientWidth * 0.8, 240), behavior: "smooth" });
  };

  return (
    <section className="space-y-8 py-9" aria-label="Marques et produits populaires">
      {brands.length > 0 && (
        <div className="mx-auto flex max-w-[1440px] items-center gap-2 px-4 sm:px-6 lg:px-8">
          <button type="button" onClick={() => scroll(brandsTrack.current, -1)} aria-label="Marques précédentes" className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-zinc-200 sm:flex">
            <ChevronLeft size={17} />
          </button>
          <div
            ref={brandsTrack}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            className="flex-1 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div className={`flex w-max items-center gap-8 sm:gap-12 ${paused ? "" : styles.marquee}`}>
              {[...brands, ...brands].map((brand, index) => (
                <BrandChip
                  key={`${brand.slug}-${index}`}
                  brand={brand}
                  decorative={index >= brands.length}
                />
              ))}
            </div>
          </div>
          <button type="button" onClick={() => scroll(brandsTrack.current, 1)} aria-label="Marques suivantes" className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-zinc-200 sm:flex">
            <ChevronRight size={17} />
          </button>
          <button type="button" onClick={() => setPaused((value) => !value)} aria-label={paused ? "Reprendre le défilement des marques" : "Mettre en pause le défilement des marques"} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-zinc-200 text-zinc-700">
            {paused ? <Play size={14} /> : <Pause size={14} />}
          </button>
        </div>
      )}

      {products.length > 0 && (
        <div className="mx-auto max-w-[1440px] space-y-5 px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">{sectionTitle}</h2>
          <div className="relative">
            <div ref={productsTrack} className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {products.map((product) => (
                <div key={product.id} className="w-[245px] shrink-0 snap-start sm:w-[265px]">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
            <button type="button" onClick={() => scroll(productsTrack.current, -1)} aria-label="Produits précédents" className="absolute left-1 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-zinc-900 shadow-md md:flex">
              <ChevronLeft size={20} />
            </button>
            <button type="button" onClick={() => scroll(productsTrack.current, 1)} aria-label="Produits suivants" className="absolute right-1 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-zinc-900 shadow-md md:flex">
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
