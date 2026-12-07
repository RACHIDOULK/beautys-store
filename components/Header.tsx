"use client";

import { useState } from "react";
import Link from "next/link";
import CartLink from "@/components/CartLink";
import Logo from "@/components/Logo";
import SearchBar from "@/components/SearchBar";
import UserNav from "@/components/UserNav";

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#EAE6E1] bg-white/95 backdrop-blur-sm">
      <div className="border-b border-[#F0ECE6] bg-[#FAF8F6] px-4 py-2 text-center text-xs text-[#4A4A4A]">
        <p className="tracking-wide">
          Livraison rapide partout au Maroc <span aria-hidden="true">•</span>{" "}
          Paiement à la livraison <span aria-hidden="true">•</span> Produits
          authentiques
        </p>
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="rounded-md p-2 text-[#1F1F1F] hover:bg-[#FAF8F6] lg:hidden"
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

        <div className="shrink-0">
          <Logo size="md" />
        </div>

        <div className="mx-6 hidden max-w-md flex-1 md:flex">
          <SearchBar />
        </div>

        <div className="flex items-center gap-4 text-sm text-[#1F1F1F]">
          <Link
            href="#"
            className="hidden transition hover:text-[#C58F99] sm:inline-block"
          >
            Favoris
          </Link>
          <div className="hidden sm:block">
            <UserNav />
          </div>
          <CartLink />
        </div>
      </div>

      <nav
        aria-label="Navigation principale"
        style={{ fontFamily: "var(--font-menu), sans-serif" }}
        className="border-b border-t border-[#EAE6E1] bg-white"
      >
        <div className="mx-auto flex h-12 max-w-[1400px] items-center justify-start gap-6 overflow-x-auto whitespace-nowrap px-4 text-[13.5px] font-semibold tracking-[0.01em] text-[#1F1F1F] no-scrollbar sm:gap-7 sm:px-6 sm:text-[14px] lg:justify-center lg:px-10 xl:gap-9">
          <Link
            href="/categorie/maquillage"
            className="inline-flex h-full shrink-0 items-center border-b-2 border-transparent transition-colors hover:border-[#1F1F1F] hover:font-bold"
          >
            Maquillage
          </Link>
          <Link
            href="/categorie/parfum"
            className="inline-flex h-full shrink-0 items-center border-b-2 border-transparent transition-colors hover:border-[#1F1F1F] hover:font-bold"
          >
            Parfum
          </Link>
          <Link
            href="/categorie/soin"
            className="inline-flex h-full shrink-0 items-center border-b-2 border-transparent transition-colors hover:border-[#1F1F1F] hover:font-bold"
          >
            Soin Visage
          </Link>
          <Link
            href="/categorie/corps-bain"
            className="inline-flex h-full shrink-0 items-center border-b-2 border-transparent transition-colors hover:border-[#1F1F1F] hover:font-bold"
          >
            Corps &amp; Bain
          </Link>
          <Link
            href="/categorie/cheveux"
            className="inline-flex h-full shrink-0 items-center border-b-2 border-transparent transition-colors hover:border-[#1F1F1F] hover:font-bold"
          >
            Cheveux
          </Link>
          <Link
            href="/korean-beauty"
            className="inline-flex h-full shrink-0 items-center border-b-2 border-transparent transition-colors hover:border-[#1F1F1F] hover:font-bold"
          >
            Korean Beauty
          </Link>
          <Link
            href="/nouveautes-tendances"
            className="inline-flex h-full shrink-0 items-center border-b-2 border-transparent transition-colors hover:border-[#1F1F1F] hover:font-bold"
          >
            Nouveautés &amp; Tendances
          </Link>
          <Link
            href="/marques"
            className="inline-flex h-full shrink-0 items-center border-b-2 border-transparent transition-colors hover:border-[#1F1F1F] hover:font-bold"
          >
            Marques
          </Link>
          <Link
            href="/beautys-collection"
            className="inline-flex h-full shrink-0 items-center border-b-2 border-transparent font-bold text-[#9D2E6B] transition-colors hover:border-[#9D2E6B]"
          >
            Beautys Collection
          </Link>
          <Link
            href="/bons-plans-cadeaux"
            className="inline-flex h-full shrink-0 items-center border-b-2 border-transparent transition-colors hover:border-[#1F1F1F] hover:font-bold"
          >
            Bons plans &amp; Cadeaux
          </Link>
        </div>
      </nav>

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
