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
    <div className="flex flex-col-reverse items-start gap-4 sm:flex-row sm:gap-6">
      {images.length > 1 && (
        <div className="flex shrink-0 gap-2 overflow-x-auto pb-1 sm:w-14 sm:flex-col sm:overflow-y-auto sm:overflow-x-hidden sm:pb-0">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setSelectedIndex(index)}
              aria-label={`Afficher l’image ${index + 1} sur ${images.length}`}
              aria-pressed={index === activeIndex}
              className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-[4px] bg-white p-0.5 sm:h-14 sm:w-14 ${
                index === activeIndex
                  ? "border-2 border-black"
                  : "border border-zinc-200 hover:border-zinc-400"
              }`}
            >
              <Image
                src={image}
                alt=""
                className="rounded-[2px] object-cover"
                fill
                sizes="80px"
                unoptimized
              />
            </button>
          ))}
        </div>
      )}

      <div className="relative flex min-h-[380px] w-full min-w-0 flex-1 items-center justify-center bg-white p-4 sm:min-h-[540px] sm:p-8">
        <Image
          src={selectedImage}
          alt={alt}
          className="object-contain"
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          unoptimized
          priority
        />
      </div>
    </div>
  );
}
