"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { Play, X, ZoomIn } from "lucide-react";
import { useProductImageSelection } from "@/components/ProductImageSelectionContext";

export type GalleryMediaItem =
  | { id: string; type: "image"; url: string; alt?: string }
  | { id: string; type: "video"; url: string; posterUrl?: string; alt?: string };

function getYouTubeEmbedUrl(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase();
    let id: string | null = null;
    if (host === "youtu.be" || host === "www.youtu.be") {
      id = url.pathname.split("/").filter(Boolean)[0] ?? null;
    } else if (host === "youtube.com" || host === "www.youtube.com" || host === "m.youtube.com") {
      id = url.searchParams.get("v");
      if (!id && url.pathname.startsWith("/shorts/")) id = url.pathname.split("/")[2] ?? null;
      if (!id && url.pathname.startsWith("/embed/")) id = url.pathname.split("/")[2] ?? null;
    }
    return id && /^[\w-]{11}$/.test(id)
      ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`
      : null;
  } catch {
    return null;
  }
}

export default function ProductGallery({
  items,
  productTitle,
}: {
  items: GalleryMediaItem[];
  productTitle: string;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const imageSelection = useProductImageSelection();
  const selectedImageIndex = imageSelection?.selectedImageUrl
    ? items.findIndex((item) => item.type === "image" && item.url === imageSelection.selectedImageUrl)
    : -1;
  const activeIndex = selectedImageIndex >= 0 ? selectedImageIndex : Math.min(activeIdx, Math.max(0, items.length - 1));
  const activeItem = items[activeIndex] ?? items[0];
  const youtubeEmbed = useMemo(
    () => activeItem?.type === "video" ? getYouTubeEmbedUrl(activeItem.url) : null,
    [activeItem],
  );

  useEffect(() => {
    if (!zoomOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setZoomOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [zoomOpen]);

  if (!activeItem) return null;

  return (
    <div className="flex flex-col-reverse items-start gap-4 sm:flex-row sm:gap-6">
      <div className="flex shrink-0 gap-2 overflow-x-auto pb-1 sm:w-14 sm:flex-col sm:overflow-x-hidden sm:overflow-y-auto sm:pb-0">
        {items.map((item, index) => {
          const active = index === activeIndex;
          const thumbnail = item.type === "video"
            ? item.posterUrl || items.find((media) => media.type === "image")?.url
            : item.url;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveIdx(index);
                imageSelection?.setSelectedImageUrl(item.type === "image" ? item.url : null);
              }}
              aria-label={item.type === "video" ? `Lire la vidéo ${index + 1}` : `Afficher l’image ${index + 1}`}
              aria-pressed={active}
              className={`relative h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-[4px] bg-white p-0.5 transition-all ${active ? "border-2 border-black" : "border border-zinc-200 hover:border-zinc-400"}`}
            >
              {thumbnail ? <Image src={thumbnail} alt={item.alt || `${productTitle} ${index + 1}`} fill sizes="56px" className="rounded-[2px] object-cover" unoptimized /> : <span className="block h-full w-full bg-zinc-100" />}
              {item.type === "video" && <span className="absolute inset-0 flex items-center justify-center bg-black/35"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-black shadow"><Play size={12} fill="currentColor" className="ml-0.5" /></span></span>}
            </button>
          );
        })}
      </div>

      <div className="flex min-h-[380px] w-full min-w-0 flex-1 items-center justify-center bg-white p-4 sm:min-h-[540px] sm:p-8">
        {activeItem.type === "video" ? (
          youtubeEmbed ? (
            <div className="aspect-video max-h-[500px] w-full overflow-hidden rounded-xl border border-zinc-200 bg-black">
              <iframe
                src={youtubeEmbed}
                title={activeItem.alt || productTitle}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          ) : (
            <video key={activeItem.url} src={activeItem.url} poster={activeItem.posterUrl} controls autoPlay playsInline preload="metadata" className="max-h-[500px] w-full rounded-xl bg-black object-contain" />
          )
        ) : (
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label="Agrandir l’image du produit"
            className="group relative flex max-h-[500px] max-w-full cursor-zoom-in items-center justify-center"
          >
            <Image src={activeItem.url} alt={activeItem.alt || productTitle} width={900} height={900} className="max-h-[500px] max-w-full w-auto object-contain transition-opacity duration-200" sizes="(max-width: 1024px) 100vw, 50vw" unoptimized priority />
            <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 bg-white/95 text-zinc-900 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              <ZoomIn size={18} />
            </span>
          </button>
        )}
      </div>
      {zoomOpen && activeItem.type === "image" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Image agrandie : ${productTitle}`}
          className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 bg-black/90 p-4 pb-6 sm:gap-5 sm:p-8"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            aria-label="Fermer l’image agrandie"
            onClick={() => setZoomOpen(false)}
            className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white text-zinc-900 shadow-lg"
          >
            <X size={22} />
          </button>
          <div className="flex min-h-0 flex-1 items-center justify-center pt-10" onClick={(event) => event.stopPropagation()}>
            <Image
              src={activeItem.url}
              alt={activeItem.alt || productTitle}
              width={1600}
              height={1600}
              className="max-h-full max-w-full cursor-zoom-out object-contain"
              sizes="100vw"
              unoptimized
              priority
            />
          </div>
          <div
            className="flex max-w-full shrink-0 items-center gap-2 overflow-x-auto rounded-xl bg-black/50 p-2"
            aria-label="Toutes les images du produit"
            onClick={(event) => event.stopPropagation()}
          >
            {items.map((item, index) => item.type === "image" ? (
              <button
                key={item.id}
                type="button"
                aria-label={`Afficher l’image ${index + 1} agrandie`}
                aria-pressed={index === activeIndex}
                onClick={() => {
                  setActiveIdx(index);
                  imageSelection?.setSelectedImageUrl(item.url);
                }}
                className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-white p-0.5 sm:h-16 sm:w-16 ${index === activeIndex ? "ring-2 ring-white" : "opacity-70 hover:opacity-100"}`}
              >
                <Image src={item.url} alt="" fill sizes="64px" className="object-contain" unoptimized />
              </button>
            ) : null)}
          </div>
        </div>
      )}
    </div>
  );
}
