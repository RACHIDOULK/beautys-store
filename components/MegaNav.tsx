"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  MEGA_MENU_ITEMS,
  type MegaMenuLink,
  type NavItemConfig,
} from "@/data/megaMenu";

function getLinkClass(variant?: MegaMenuLink["variant"]) {
  switch (variant) {
    case "bold":
      return "text-[14px] font-bold text-[#1F1F1F] transition-colors hover:text-[#9D2E6B]";
    case "promo":
      return "text-[14px] font-bold leading-snug text-[#B81D24] transition-opacity hover:opacity-80";
    case "brand":
      return "text-[14px] font-bold text-[#9D2E6B] transition-opacity hover:opacity-80";
    default:
      return "text-[13.5px] font-normal text-[#2D2D2D] transition-colors hover:text-[#9D2E6B]";
  }
}

export default function MegaNav() {
  const [activeItem, setActiveItem] = useState<NavItemConfig | null>(null);
  const [overlayTop, setOverlayTop] = useState<number | null>(null);
  const navContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeItem?.columns) {
      setOverlayTop(null);
      return;
    }

    const updateOverlayTop = () => {
      const bottom = navContainerRef.current?.getBoundingClientRect().bottom;
      if (typeof bottom === "number") setOverlayTop(bottom);
    };

    updateOverlayTop();
    window.addEventListener("resize", updateOverlayTop);
    return () => window.removeEventListener("resize", updateOverlayTop);
  }, [activeItem]);

  return (
    <div
      ref={navContainerRef}
      style={{ fontFamily: "var(--font-menu), sans-serif" }}
      className="relative border-y border-black bg-white shadow-[0_2px_5px_rgba(0,0,0,0.45)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:z-[1] before:h-1/2 before:bg-gradient-to-b before:from-black/20 before:via-black/10 before:to-transparent"
      onMouseLeave={() => setActiveItem(null)}
      onKeyDown={(event) => {
        if (event.key === "Escape") setActiveItem(null);
      }}
    >
      <nav aria-label="Navigation principale">
        <div className="mx-auto flex h-[54px] w-full max-w-[1440px] items-center justify-between gap-4 overflow-x-auto whitespace-nowrap px-4 no-scrollbar lg:px-6">
          {MEGA_MENU_ITEMS.map((item) => {
            const isOpen = activeItem?.id === item.id;
            const menuId = `mega-menu-${item.id}`;

            return (
              <div
                key={item.id}
                className="flex h-full shrink-0 items-center"
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") {
                    setActiveItem(item.columns ? item : null);
                  }
                }}
              >
                <Link
                  href={item.href}
                  onClick={() => setActiveItem(null)}
                  onFocus={() => setActiveItem(item.columns ? item : null)}
                  style={
                    item.highlightColor
                      ? { color: item.highlightColor }
                      : undefined
                  }
                  className={`inline-flex h-full items-center border-b-[3px] text-[15px] font-medium tracking-[0.01em] transition-colors ${
                    isOpen
                      ? "border-[#1F1F1F] text-[#1F1F1F]"
                      : "border-transparent text-[#1F1F1F] hover:border-[#1F1F1F]"
                  }`}
                >
                  {item.label}
                </Link>
                {item.columns && (
                  <button
                    type="button"
                    aria-label={`${isOpen ? "Fermer" : "Ouvrir"} le menu ${item.label}`}
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? menuId : undefined}
                    onClick={() =>
                      setActiveItem((current) =>
                        current?.id === item.id ? null : item,
                      )
                    }
                    className="ml-1 inline-flex h-full items-center px-1 text-xs text-[#6B655F] lg:hidden"
                  >
                    <span aria-hidden="true">{isOpen ? "▴" : "▾"}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </nav>

      {activeItem?.columns && overlayTop !== null && (
        <button
          type="button"
          aria-label="Fermer le menu de navigation"
          onClick={() => setActiveItem(null)}
          className="fixed inset-x-0 bottom-0 z-40 bg-black/45"
          style={{ top: overlayTop }}
        />
      )}

      {activeItem?.columns && (
        <div
          id={`mega-menu-${activeItem.id}`}
          className="absolute left-0 top-full z-50 w-full border-b border-[#EAE6E1] bg-white shadow-[0_18px_35px_-15px_rgba(0,0,0,0.12)]"
        >
          <div className="mx-auto grid max-h-[75vh] w-full max-w-[1440px] grid-cols-1 gap-7 overflow-y-auto px-4 py-7 sm:grid-cols-2 sm:px-6 lg:max-h-[calc(100vh-190px)] lg:grid-cols-4 lg:gap-10 lg:overflow-y-auto lg:px-10 lg:py-9">
            {activeItem.columns.map((column, columnIndex) => (
              <div key={`${activeItem.id}-${columnIndex}`} className="space-y-7">
                {column.groups.map((group, groupIndex) => (
                  <div
                    key={`${activeItem.id}-${columnIndex}-${groupIndex}`}
                    className="space-y-3"
                  >
                    {group.heading &&
                      (group.headingHref ? (
                        <Link
                          href={group.headingHref}
                          onClick={() => setActiveItem(null)}
                          className="text-[14px] font-bold text-[#1F1F1F] transition-colors hover:text-[#9D2E6B]"
                        >
                          {group.heading}
                        </Link>
                      ) : (
                        <p className="text-[14px] font-bold text-[#1F1F1F]">
                          {group.heading}
                        </p>
                      ))}

                    <ul className="space-y-2.5">
                      {group.links.map((link) => (
                        <li key={`${link.href}-${link.label}`}>
                          <Link
                            href={link.href}
                            onClick={() => setActiveItem(null)}
                            className={`block ${getLinkClass(link.variant)}`}
                          >
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
