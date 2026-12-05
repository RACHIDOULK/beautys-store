"use client";

import { useMemo, useState } from "react";
import ProductCard, { type Product } from "@/components/ProductCard";

type ConcernFilter = "all" | "acne" | "dryness" | "spots" | "anti-aging";
type SortOption = "newest" | "price-asc" | "price-desc";

interface CategoryCatalogClientProps {
  title: string;
  subtitle?: string;
  initialProducts: Product[];
  brands: { id: string; name: string; slug: string }[];
  defaultBrandSlug?: string;
  defaultConcern?: ConcernFilter;
  loadError?: string | null;
}

const concernOptions: { value: ConcernFilter; label: string }[] = [
  { value: "all", label: "Tous les besoins" },
  { value: "acne", label: "Acné & Boutons" },
  { value: "dryness", label: "Peau Sèche" },
  { value: "spots", label: "Taches & Éclat" },
  { value: "anti-aging", label: "Anti-Âge" },
];

const concernKeywords: Record<Exclude<ConcernFilter, "all">, string[]> = {
  acne: ["acne", "bouton", "imperfection", "pimple", "blemish"],
  dryness: ["peau seche", "secheresse", "dry skin", "deshydrat"],
  spots: ["tache", "eclat", "hyperpigmentation", "dark spot"],
  "anti-aging": ["anti-age", "ride", "wrinkle", "aging", "mature"],
};

function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function matchesConcern(product: Product, concern: Exclude<ConcernFilter, "all">) {
  const text = normalizeText(`${product.name} ${product.description ?? ""}`);
  return concernKeywords[concern].some((keyword) =>
    text.includes(normalizeText(keyword)),
  );
}

export default function CategoryCatalogClient({
  title,
  subtitle,
  initialProducts,
  brands,
  defaultBrandSlug = "all",
  defaultConcern = "all",
  loadError,
}: CategoryCatalogClientProps) {
  const [selectedBrand, setSelectedBrand] = useState(defaultBrandSlug);
  const [selectedConcern, setSelectedConcern] =
    useState<ConcernFilter>(defaultConcern);
  const [sortBy, setSortBy] = useState<SortOption>("newest");

  const filteredProducts = useMemo(() => {
    const selectedBrandName = brands.find(
      (brand) => brand.slug === selectedBrand,
    )?.name;
    const products = initialProducts.filter((product) => {
      const brandMatch =
        selectedBrand === "all" || product.brand === selectedBrandName;
      const concernMatch =
        selectedConcern === "all" ||
        matchesConcern(product, selectedConcern);
      return brandMatch && concernMatch;
    });

    if (sortBy === "price-asc") {
      return [...products].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price-desc") {
      return [...products].sort((a, b) => b.price - a.price);
    }
    return products;
  }, [brands, initialProducts, selectedBrand, selectedConcern, sortBy]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-[#EAE6E1] pb-6">
        <h1 className="text-2xl font-light text-[#1F1F1F] sm:text-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 text-sm text-[#6B655F]">{subtitle}</p>
        )}
      </div>

      <div className="mb-8 flex flex-col gap-4 rounded-xl border border-[#EAE6E1] bg-[#FAF8F6] p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedBrand}
            onChange={(event) => setSelectedBrand(event.target.value)}
            aria-label="Filtrer par marque"
            className="rounded-full border border-[#EAE6E1] bg-white px-4 py-2 text-sm text-[#1F1F1F] focus:border-[#C58F99] focus:outline-none"
          >
            <option value="all">Toutes les marques</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.slug}>
                {brand.name}
              </option>
            ))}
          </select>

          <select
            value={selectedConcern}
            onChange={(event) => {
              const option = concernOptions.find(
                (item) => item.value === event.target.value,
              );
              if (option) setSelectedConcern(option.value);
            }}
            aria-label="Filtrer par besoin"
            className="rounded-full border border-[#EAE6E1] bg-white px-4 py-2 text-sm text-[#1F1F1F] focus:border-[#C58F99] focus:outline-none"
          >
            {concernOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {(selectedBrand !== "all" || selectedConcern !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSelectedBrand("all");
                setSelectedConcern("all");
              }}
              className="px-2 py-1 text-xs text-[#C58F99] hover:underline"
            >
              Réinitialiser
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 md:justify-end">
          <span className="text-xs text-[#7A746E]">
            {filteredProducts.length} produit(s)
          </span>
          <select
            value={sortBy}
            onChange={(event) => {
              const value = event.target.value;
              if (
                value === "newest" ||
                value === "price-asc" ||
                value === "price-desc"
              ) {
                setSortBy(value);
              }
            }}
            aria-label="Trier les produits"
            className="rounded-full border border-[#EAE6E1] bg-white px-4 py-2 text-sm text-[#1F1F1F] focus:border-[#C58F99] focus:outline-none"
          >
            <option value="newest">Nouveautés</option>
            <option value="price-asc">Prix : croissant</option>
            <option value="price-desc">Prix : décroissant</option>
          </select>
        </div>
      </div>

      {loadError ? (
        <p
          className="rounded-xl border border-red-200 bg-red-50 py-12 text-center text-sm text-red-700"
          role="alert"
        >
          Une erreur est survenue pendant le chargement des produits.
        </p>
      ) : filteredProducts.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-[#EAE6E1] bg-[#FAF8F6] py-16 text-center">
          <p className="text-sm text-[#6B655F]">
            Aucun produit ne correspond aux filtres sélectionnés.
          </p>
        </div>
      )}
    </div>
  );
}
