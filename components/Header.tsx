"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import CartLink from "@/components/CartLink";
import UserNav from "@/components/UserNav";

type SearchFormProps = {
  searchQuery?: string;
  categoryQuery?: string;
  brandQuery?: string;
  concernFilter?: string;
};

const brands = [
  { name: "CeraVe", slug: "cerave" },
  { name: "The Ordinary", slug: "the-ordinary" },
  { name: "La Roche-Posay", slug: "la-roche-posay" },
];

function SearchForm({
  searchQuery = "",
  categoryQuery = "",
  brandQuery = "",
  concernFilter,
}: SearchFormProps) {
  const key = `${searchQuery}:${categoryQuery}:${brandQuery}:${concernFilter ?? ""}`;

  return (
    <form
      key={key}
      action="/"
      role="search"
      className="mx-6 hidden max-w-md flex-1 md:flex"
    >
      <div className="relative w-full">
        <input
          type="search"
          name="search"
          defaultValue={searchQuery}
          placeholder="Rechercher un produit ou une marque..."
          className="w-full rounded-full border border-[#EAE6E1] bg-[#FAF8F6] py-2 pl-4 pr-10 text-sm text-[#1F1F1F] placeholder-[#8C857E] transition focus:border-[#C58F99] focus:outline-none"
        />
        {categoryQuery && (
          <input type="hidden" name="category" value={categoryQuery} />
        )}
        {brandQuery && <input type="hidden" name="brand" value={brandQuery} />}
        {concernFilter && (
          <input type="hidden" name="concern" value={concernFilter} />
        )}
        <span className="absolute right-3.5 top-2.5 text-[#8C857E]">
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="m21 21-4.35-4.35M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z"
            />
          </svg>
        </span>
      </div>
    </form>
  );
}

function SearchFormFromUrl() {
  const searchParams = useSearchParams();

  return (
    <SearchForm
      searchQuery={searchParams.get("search") ?? ""}
      categoryQuery={searchParams.get("category") ?? ""}
      brandQuery={searchParams.get("brand") ?? ""}
      concernFilter={searchParams.get("concern") ?? undefined}
    />
  );
}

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

        <Link
          href="/"
          className="shrink-0 text-2xl font-light uppercase tracking-[0.2em] text-[#1F1F1F]"
        >
          BEAUTYS<span className="font-semibold text-[#C58F99]">.MA</span>
        </Link>

        <Suspense fallback={<SearchForm />}>
          <SearchFormFromUrl />
        </Suspense>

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
        className="hidden border-t border-[#F3EFEA] bg-white lg:block"
      >
        <ul className="mx-auto flex h-11 max-w-7xl items-center justify-center gap-8 px-8 text-sm text-[#2C2C2C]">
          <li>
            <Link href="/" className="font-medium transition hover:text-[#C58F99]">
              Nouveautés
            </Link>
          </li>
          <li className="group relative py-2.5">
            <Link
              href="/categorie/soin"
              className="flex items-center gap-1 transition hover:text-[#C58F99]"
            >
              Soin Visage <span className="text-xs opacity-60">▾</span>
            </Link>
            <div className="invisible absolute left-0 top-full z-50 w-56 rounded-lg border border-[#EAE6E1] bg-white py-2 opacity-0 shadow-sm transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
              {brands.map((brand) => (
                <Link
                  key={brand.slug}
                  href={`/categorie/soin?brand=${brand.slug}`}
                  className="block px-4 py-2 hover:bg-[#FAF8F6]"
                >
                  {brand.name}
                </Link>
              ))}
              <Link
                href="/categorie/soin?concern=acne"
                className="block px-4 py-2 hover:bg-[#FAF8F6]"
              >
                Acné &amp; Boutons
              </Link>
              <Link
                href="/categorie/soin?concern=dryness"
                className="block px-4 py-2 hover:bg-[#FAF8F6]"
              >
                Peau Sèche
              </Link>
            </div>
          </li>
          <li>
            <Link
              href="/categorie/maquillage"
              className="transition hover:text-[#C58F99]"
            >
              Maquillage
            </Link>
          </li>
          <li>
            <Link
              href="/categorie/cheveux"
              className="transition hover:text-[#C58F99]"
            >
              Cheveux
            </Link>
          </li>
          <li className="group relative py-2.5">
            <Link
              href="/?category=Marques"
              className="flex items-center gap-1 transition hover:text-[#C58F99]"
            >
              Marques <span className="text-xs opacity-60">▾</span>
            </Link>
            <div className="invisible absolute left-0 top-full z-50 w-48 rounded-lg border border-[#EAE6E1] bg-white py-2 opacity-0 shadow-sm transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
              {brands.map((brand) => (
                <Link
                  key={brand.slug}
                  href={`/?brand=${encodeURIComponent(brand.name)}`}
                  className="block px-4 py-2 hover:bg-[#FAF8F6]"
                >
                  {brand.name}
                </Link>
              ))}
            </div>
          </li>
          <li>
            <Link
              href="/categorie/parfums"
              className="font-medium text-[#C58F99] transition hover:opacity-80"
            >
              Promotions
            </Link>
          </li>
        </ul>
      </nav>

      {mobileMenuOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Navigation mobile"
          className="space-y-3 border-t border-[#EAE6E1] bg-white px-4 py-4 text-sm text-[#2C2C2C] lg:hidden"
        >
          <Link href="/" className="block py-1.5 font-medium">
            Nouveautés
          </Link>
          <Link href="/categorie/soin" className="block py-1.5">
            Soin Visage
          </Link>
          {brands.map((brand) => (
            <Link
              key={brand.slug}
              href={`/categorie/soin?brand=${brand.slug}`}
              className="block py-1.5 pl-4"
            >
              {brand.name}
            </Link>
          ))}
          <Link href="/categorie/maquillage" className="block py-1.5">
            Maquillage
          </Link>
          <Link href="/categorie/cheveux" className="block py-1.5">
            Cheveux
          </Link>
          <Link href="/?category=Marques" className="block py-1.5">
            Marques
          </Link>
          <Link
            href="/categorie/parfums"
            className="block py-1.5 font-medium text-[#C58F99]"
          >
            Promotions
          </Link>
        </nav>
      )}
    </header>
  );
}
