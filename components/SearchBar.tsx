"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type SearchResult = {
  id: number;
  name: string;
  brand: string | null;
  price: number;
  image_url: string | null;
};

type SearchState = {
  query: string;
  status: "loading" | "ready" | "error";
  results: SearchResult[];
  errorMessage?: string;
};

export default function SearchBar() {
  const [query, setQuery] = useState("");
  const [searchState, setSearchState] = useState<SearchState>({
    query: "",
    status: "ready",
    results: [],
  });
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const trimmedQuery = query.trim();
  const currentSearch =
    searchState.query === trimmedQuery ? searchState : null;
  const loading =
    trimmedQuery.length >= 2 &&
    (!currentSearch || currentSearch.status === "loading");
  const results = currentSearch?.results ?? [];
  const errorMessage =
    currentSearch?.status === "error" ? currentSearch.errorMessage : null;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmedQuery = query.trim();
    let active = true;

    if (trimmedQuery.length < 2) {
      return;
    }

    const timer = window.setTimeout(async () => {
      setSearchState({
        query: trimmedQuery,
        status: "loading",
        results: [],
      });

      try {
        const searchPattern = `%${trimmedQuery}%`;
        const [nameSearch, brandSearch] = await Promise.all([
          supabase
            .from("products")
            .select("id, name, brand, price, image_url")
            .ilike("name", searchPattern)
            .order("id", { ascending: false })
            .limit(6)
            .returns<SearchResult[]>(),
          supabase
            .from("products")
            .select("id, name, brand, price, image_url")
            .ilike("brand", searchPattern)
            .order("id", { ascending: false })
            .limit(6)
            .returns<SearchResult[]>(),
        ]);

        if (!active) return;

        const searchError = nameSearch.error ?? brandSearch.error;
        if (searchError) {
          console.error("Could not search products:", searchError.message);
          setSearchState({
            query: trimmedQuery,
            status: "error",
            results: [],
            errorMessage: "La recherche est momentanément indisponible.",
          });
          return;
        }

        const matches = new Map<number, SearchResult>();
        for (const product of [
          ...(nameSearch.data ?? []),
          ...(brandSearch.data ?? []),
        ]) {
          matches.set(product.id, product);
        }
        setSearchState({
          query: trimmedQuery,
          status: "ready",
          results: [...matches.values()].slice(0, 6),
        });
      } catch (error) {
        if (!active) return;
        console.error("Could not search products:", error);
        setSearchState({
          query: trimmedQuery,
          status: "error",
          results: [],
          errorMessage: "La recherche est momentanément indisponible.",
        });
      }
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  return (
    <div ref={containerRef} className="relative w-full">
      <input
        type="search"
        value={query}
        onFocus={() => query.trim().length >= 2 && setOpen(true)}
        onChange={(event) => {
          const value = event.target.value;
          setQuery(value);
          setOpen(value.trim().length >= 2);
        }}
        placeholder="Rechercher un produit ou une marque..."
        aria-label="Rechercher un produit ou une marque"
        role="combobox"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="product-search-results"
        autoComplete="off"
        className="h-12 w-full rounded-full border border-transparent bg-[#F3F2F0] py-2 pl-12 pr-4 text-base text-[#1F1F1F] placeholder:text-[#757575] transition hover:bg-[#ECEAE7] focus:border-transparent focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#1F1F1F]"
      />
      <span
        aria-hidden="true"
        className="absolute left-3.5 top-3.5 text-[#1F1F1F]"
      >
        {loading ? (
          <span className="text-sm">...</span>
        ) : (
          <svg
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.75}
              d="m21 21-4.35-4.35M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z"
            />
          </svg>
        )}
      </span>

      {open && (
        <div
          id="product-search-results"
          className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-[#EAE6E1] bg-white shadow-lg"
        >
          {loading ? (
            <p className="p-4 text-center text-xs text-[#7A746E]">
              Recherche en cours...
            </p>
          ) : errorMessage ? (
            <p className="p-4 text-center text-xs text-red-700" role="alert">
              {errorMessage}
            </p>
          ) : results.length > 0 ? (
            <ul
              role="listbox"
              className="divide-y divide-[#F5F1EC]"
            >
              {results.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/produit/${item.id}`}
                    role="option"
                    aria-selected={false}
                    onClick={() => {
                      setOpen(false);
                      setQuery("");
                    }}
                    className="flex items-center gap-3 p-3 transition hover:bg-[#FAF8F6]"
                  >
                    {item.image_url ? (
                      <Image
                        src={item.image_url}
                        alt={item.name}
                        width={44}
                        height={44}
                        unoptimized
                        className="h-11 w-11 rounded-lg border border-[#EAE6E1] bg-[#FAF8F6] object-contain"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#EAE6E1] bg-[#FAF8F6] text-sm text-[#8C857E]"
                      >
                        B
                      </span>
                    )}
                    <span className="min-w-0 flex-grow">
                      {item.brand && (
                        <span className="block text-[10px] uppercase tracking-wider text-[#8C857E]">
                          {item.brand}
                        </span>
                      )}
                      <span className="block truncate text-xs font-medium text-[#1F1F1F]">
                        {item.name}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-[#1F1F1F]">
                      {item.price} DH
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-4 text-center text-xs text-[#7A746E]">
              Aucun produit trouvé pour « {query} »
            </p>
          )}
        </div>
      )}
    </div>
  );
}
