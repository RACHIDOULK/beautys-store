"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

interface AnnouncementItem {
  id: number;
  text: string;
  href?: string;
}

const ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: 1,
    text: "LIVRAISON RAPIDE PARTOUT AU MAROC • PAIEMENT À LA LIVRAISON • 24H À 48H",
    href: "/livraison",
  },
  {
    id: 2,
    text: "PAIEMENT À LA LIVRAISON EN ESPÈCES SUR TOUT LE MAROC • PRODUITS 100% AUTHENTIQUES",
    href: "/paiement",
  },
  {
    id: 3,
    text: "SOINS & COSMÉTIQUES AUTHENTIQUES SÉLECTIONNÉS AVEC SOIN SUR BEAUTYS.MA",
    href: "/engagements",
  },
];

export default function AnnouncementSlider() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % ANNOUNCEMENTS.length);
    }, 3500);

    return () => clearInterval(timer);
  }, [isPaused]);

  const current = ANNOUNCEMENTS[activeIndex];

  return (
    <div
      style={{ fontFamily: "var(--font-menu), sans-serif" }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="w-full border-b border-[#EFC8D2] bg-[#F8DCE3] text-[#1F1F1F] sm:h-9"
    >
      <div className="flex min-h-9 w-full items-center justify-center px-4 py-2 text-center sm:h-full sm:min-h-0 sm:py-0">
        {current.href ? (
          <Link
            href={current.href}
            key={current.id}
            className="max-w-full text-[11px] font-semibold leading-4 text-[#1F1F1F] transition-opacity hover:opacity-80 sm:whitespace-nowrap sm:text-xs"
          >
            {current.text}
          </Link>
        ) : (
          <span
            key={current.id}
            className="max-w-full text-[11px] font-semibold leading-4 text-[#1F1F1F] transition-opacity sm:whitespace-nowrap sm:text-xs"
          >
            {current.text}
          </span>
        )}
      </div>
    </div>
  );
}
