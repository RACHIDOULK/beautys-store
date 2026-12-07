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
        className="hidden border-t border-[#F0ECE6] bg-white lg:block"
      >
        <div className="mx-auto flex h-11 max-w-7xl items-center justify-center gap-5 overflow-x-auto whitespace-nowrap px-4 text-xs font-bold text-[#1F1F1F] sm:gap-7 sm:px-6 sm:text-[13px] lg:px-8">
          <Link
            href="/nouveautes-tendances"
            className="shrink-0 transition-colors hover:text-[#C58F99]"
          >
            Nouveautés &amp; Tendances
          </Link>
          <Link
            href="/categorie/soin"
            className="shrink-0 transition-colors hover:text-[#C58F99]"
          >
            Soin Visage
          </Link>
          <Link
            href="/categorie/corps-bain"
            className="shrink-0 transition-colors hover:text-[#C58F99]"
          >
            Corps &amp; Bain
          </Link>
          <Link
            href="/categorie/parfum"
            className="shrink-0 transition-colors hover:text-[#C58F99]"
          >
            Parfum
          </Link>
          <Link
            href="/korean-beauty"
            className="shrink-0 transition-colors hover:text-[#C58F99]"
          >
            Korean Beauty
          </Link>
          <Link
            href="/beautys-collection"
            className="shrink-0 transition-colors hover:text-[#C58F99]"
          >
            Beautys Collection
          </Link>
          <Link
            href="/bons-plans-cadeaux"
            className="shrink-0 text-[#C58F99] transition-opacity hover:opacity-80"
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
