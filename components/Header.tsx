"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Truck } from "lucide-react";
import AnnouncementSlider from "@/components/AnnouncementSlider";
import Logo from "@/components/Logo";
import MegaNav from "@/components/MegaNav";
import SearchBar from "@/components/SearchBar";
import UserNav from "@/components/UserNav";
import { useCart } from "@/context/CartContext";

export default function Header() {
  const pathname = usePathname();
  const { cartCount } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 border-b border-[#EAE6E1] bg-white">
      <AnnouncementSlider />

      <div
        style={{ fontFamily: "var(--font-menu), sans-serif" }}
        className="mx-auto grid min-h-16 w-full max-w-[1440px] grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-3 px-4 py-2 md:h-[72px] md:min-h-0 md:gap-x-4 md:py-0 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-x-6 lg:px-6"
      >
        <button
          type="button"
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="col-start-1 row-start-1 rounded-md p-2 text-[#1F1F1F] hover:bg-[#FAF8F6] lg:hidden"
          aria-label={mobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
        >
          <svg
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            {mobileMenuOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M6 6l12 12M18 6L6 18"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </button>

        <div className="col-start-2 row-start-1 shrink-0 lg:col-start-1">
          <Logo size="md" />
        </div>

        <div className="col-span-4 row-start-2 w-full min-w-0 md:col-span-1 md:col-start-3 md:row-start-1 md:max-w-[700px] lg:col-start-2">
          <SearchBar />
        </div>

        <div className="col-start-4 row-start-1 flex shrink-0 items-center gap-2 whitespace-nowrap text-[#1F1F1F] sm:gap-3 lg:col-start-3 lg:gap-5">
          <Link
            href="/suivi-commande"
            aria-label="Suivre ma commande"
            title="Suivre ma commande"
            className="hidden items-center gap-2 whitespace-nowrap text-sm font-semibold text-[#1F1F1F] transition-colors hover:text-[#9D2E6B] sm:inline-flex"
          >
            <Truck className="h-[22px] w-[22px] shrink-0" strokeWidth={1.7} />
            <span className="hidden xl:inline">Suivre ma commande</span>
          </Link>

          <UserNav layout="inline" />

          <Link
            href="/account#favoris"
            aria-label="Ma liste d'envies"
            title="Wishlist"
            className="inline-flex shrink-0 items-center justify-center text-[#1F1F1F] transition-colors hover:text-[#9D2E6B]"
          >
            <Heart className="h-6 w-6" strokeWidth={1.7} />
          </Link>

          <Link
            href="/panier"
            aria-label="Panier"
            title="Panier"
            className="inline-flex items-center gap-2 whitespace-nowrap text-sm font-semibold text-[#1F1F1F] transition-colors hover:text-[#9D2E6B]"
          >
            <span className="relative inline-flex items-center justify-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.7}
                stroke="currentColor"
                className="h-6 w-6 shrink-0"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"
                />
              </svg>
              {cartCount > 0 && (
                <span className="absolute -right-2 -top-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#1F1F1F] px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </span>
            <span className="hidden xl:inline">Panier</span>
          </Link>
        </div>
      </div>

      <MegaNav />

      {mobileMenuOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Navigation mobile"
          className="space-y-3 border-t border-[#EAE6E1] bg-white px-4 py-4 text-sm font-bold text-[#2C2C2C] lg:hidden"
        >
          <Link href="/nouveautes-tendances" className="block py-1.5">
            Nouveautés &amp; Tendances
          </Link>
          <Link href="/categorie/soin" className="block py-1.5">
            Soin Visage
          </Link>
          <Link href="/categorie/corps-bain" className="block py-1.5">
            Corps &amp; Bain
          </Link>
          <Link href="/categorie/parfum" className="block py-1.5">
            Parfum
          </Link>
          <Link href="/korean-beauty" className="block py-1.5">
            Korean Beauty
          </Link>
          <Link href="/beautys-collection" className="block py-1.5">
            Beautys Collection
          </Link>
          <Link
            href="/bons-plans-cadeaux"
            className="block py-1.5 text-[#C58F99]"
          >
            Bons plans &amp; Cadeaux
          </Link>
        </nav>
      )}
    </header>
  );
}
