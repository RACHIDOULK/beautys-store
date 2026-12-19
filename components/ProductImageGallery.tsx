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
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      {images.length > 1 && (
        <div className="flex shrink-0 gap-2 overflow-x-auto pb-1 sm:w-20 sm:flex-col sm:overflow-y-auto sm:overflow-x-hidden sm:pb-0">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setSelectedIndex(index)}
              aria-label={`Afficher l’image ${index + 1} sur ${images.length}`}
              aria-pressed={index === activeIndex}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border bg-[#FAF8F6] sm:h-20 sm:w-20 ${
                index === activeIndex
                  ? "border-[#C58F99]"
                  : "border-[#EAE6E1]"
              }`}
            >
              <Image
                src={image}
                alt=""
                className="object-contain p-1"
                fill
                sizes="80px"
                unoptimized
              />
            </button>
          ))}
        </div>
      )}

      <div className="relative aspect-square min-w-0 flex-1 overflow-hidden rounded-2xl border border-[#EAE6E1] bg-[#FAF8F6]">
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
    </div>
  );
}
