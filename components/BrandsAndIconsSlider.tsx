"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import type { Product } from "@/components/ProductCard";
import SephoraProductCard from "@/components/SephoraProductCard";
import type { BrandOption } from "@/lib/brand-utils";
import brandLogoManifest from "@/public/brands/manifest.json";
import styles from "./BrandsAndIconsSlider.module.css";

type BrandsAndIconsSliderProps = {
  products: Product[];
  brands: BrandOption[];
  sectionTitle?: string;
};

const BRAND_LOGOS = new Map(
  brandLogoManifest.flatMap(({ slug, logoUrl }) =>
    logoUrl ? [[slug, logoUrl] as const] : [],
  ),
);

function normalizeBrandName(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function BrandChip({
  brand,
  decorative = false,
}: {
  brand: BrandOption;
  decorative?: boolean;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const normalizedSlug = normalizeBrandName(brand.name);
  const logoUrl = BRAND_LOGOS.get(brand.slug) ?? BRAND_LOGOS.get(normalizedSlug);

  return (
    <Link
      href={`/?brand=${encodeURIComponent(brand.name)}`}
      title={brand.name}
      tabIndex={decorative ? -1 : undefined}
      aria-hidden={decorative || undefined}
      className={`${styles.brandChip} flex h-16 shrink-0 items-center justify-center px-2 opacity-75 transition-opacity hover:opacity-100`}
    >
      {logoUrl && !imageFailed ? (
        // Local brand assets need direct loading so a failed optimizer request cannot hide the logo.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUrl}
          alt={brand.name}
          draggable={false}
          onError={() => setImageFailed(true)}
          className="max-h-10 max-w-full object-contain grayscale transition-all hover:grayscale-0"
        />
      ) : (
        <span className="whitespace-nowrap text-sm font-bold uppercase tracking-[0.12em] text-zinc-700 hover:text-zinc-950 sm:text-base">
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
  const dragState = useRef<{ startX: number; startScrollLeft: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  if (brands.length === 0 && products.length === 0) return null;

  const startBrandDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const track = event.currentTarget;
    dragState.current = {
      startX: event.clientX,
      startScrollLeft: track.scrollLeft,
      moved: false,
    };
    const anchor = event.target instanceof Element ? event.target.closest("a") : null;
    (anchor ?? track).setPointerCapture(event.pointerId);
  };

  const moveBrandDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragState.current;
    if (!drag) return;
    const delta = event.clientX - drag.startX;
    if (Math.abs(delta) > 4) {
      drag.moved = true;
      suppressClick.current = true;
      setIsDragging(true);
    }
    if (drag.moved) {
      const track = event.currentTarget;
      const marquee = track.firstElementChild as HTMLElement | null;
      const firstCopy = marquee?.firstElementChild as HTMLElement | null;
      const cycleWidth = firstCopy?.offsetWidth ?? track.scrollWidth / 2;
      const targetScroll = drag.startScrollLeft - delta;
      if (cycleWidth > 0) {
        track.scrollLeft = ((targetScroll % cycleWidth) + cycleWidth) % cycleWidth;
      }
    }
  };

  const endBrandDrag = () => {
    dragState.current = null;
    setIsDragging(false);
    if (suppressClick.current) {
      window.setTimeout(() => {
        suppressClick.current = false;
      }, 0);
    }
  };

  return (
    <section className="space-y-8 py-9" aria-label="Marques et produits populaires">
      {brands.length > 0 && (
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div
            ref={brandsTrack}
            onPointerDown={startBrandDrag}
            onPointerMove={moveBrandDrag}
            onPointerUp={endBrandDrag}
            onPointerCancel={endBrandDrag}
            onClickCapture={(event) => {
              if (!suppressClick.current) return;
              event.preventDefault();
              event.stopPropagation();
              suppressClick.current = false;
            }}
            className={`${styles.brandViewport} flex-1 overflow-x-auto py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${isDragging ? "cursor-grabbing" : "cursor-grab"} touch-pan-y select-none`}
          >
            <div className={`flex w-max ${styles.marquee} ${isDragging ? styles.paused : ""}`}>
              {[0, 1].map((copy) => (
                <div
                  key={copy}
                  aria-hidden={copy === 1 || undefined}
                  className="flex shrink-0 items-center gap-6 pr-6"
                >
                  {brands.map((brand) => (
                    <BrandChip
                      key={`${brand.slug}-${copy}`}
                      brand={brand}
                      decorative={copy === 1}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {products.length > 0 && (
        <div className="mx-auto max-w-[1440px] space-y-5 px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">{sectionTitle}</h2>
          <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {products.map((product) => (
              <div key={product.id} className="w-[245px] shrink-0 snap-start sm:w-[265px]">
                <SephoraProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
