"use client";

import Image from "next/image";
import { useState } from "react";

type ProductImageGalleryProps = {
  images: string[];
  alt: string;
};

export default function ProductImageGallery({
  images,
  alt,
}: ProductImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeIndex = Math.min(selectedIndex, images.length - 1);
  const selectedImage = images[activeIndex];

  if (!selectedImage) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-2xl border border-[#EAE6E1] bg-[#FAF8F6] text-sm text-[#8C857E]">
        Image indisponible
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-[#EAE6E1] bg-[#FAF8F6]">
        <Image
          src={selectedImage}
          alt={alt}
          className="object-contain p-8"
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          unoptimized
          priority
        />
      </div>

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setSelectedIndex(index)}
              aria-label={`Afficher l’image ${index + 1} sur ${images.length}`}
              aria-pressed={index === activeIndex}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border bg-[#FAF8F6] ${
                index === selectedIndex
                  ? "border-[#C58F99]"
                  : "border-[#EAE6E1]"
              }`}
            >
              <Image
                src={image}
                alt=""
                className="object-contain p-1"
                fill
                sizes="64px"
                unoptimized
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
