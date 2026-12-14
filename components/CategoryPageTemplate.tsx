"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Heart,
  ChevronDown,
  ChevronUp,
  ShoppingBag,
  SlidersHorizontal,
  Truck,
  ShieldCheck,
  Sparkles,
  RotateCcw,
} from "lucide-react";

export interface CategoryProductItem {
  id: string;
  brand: string;
  title: string;
  subtitle: string;
  priceDh: number;
  shadesCount?: number;
  badge?: "NEW" | "EXCLUSIVITÉ" | "TOP";
  imageUrl: string;
  inStock: boolean;
  finish?: string;
  coverage?: string;
  skinType?: string;
  subcategory?: string;
}

export interface CategoryGuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface CategoryPageConfig {
  slug: string;
  breadcrumbTrail: { label: string; href: string }[];
  title: string;
  bannerDescription: string;
  quickChips: { label: string; href: string }[];
  availableBrands: string[];
  products: CategoryProductItem[];
  guideIntroParagraphs: string[];
  guideSections: CategoryGuideSection[];
}

interface CategoryPageTemplateProps {
  config: CategoryPageConfig;
  onAddToCart?: (product: CategoryProductItem) => void;
}

export default function CategoryPageTemplate({
  config,
  onAddToCart,
}: CategoryPageTemplateProps) {
  const [topSearch, setTopSearch] = useState("");
  const [brandSearch, setBrandSearch] = useState("");
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedBadge, setSelectedBadge] = useState<string>("all");
  const [maxPrice, setMaxPrice] = useState<number>(1200);
  const [sortBy, setSortBy] = useState<string>("featured");
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [visibleCount, setVisibleCount] = useState<number>(12);

  const [openFilters, setOpenFilters] = useState({
    brands: true,
    price: true,
    badges: true,
    finish: true,
    skinType: true,
  });

  const [selectedFinish, setSelectedFinish] = useState<string>("all");
  const [selectedSkinType, setSelectedSkinType] = useState<string>("all");

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAdd = (product: CategoryProductItem) => {
    setAddedIds((prev) => ({ ...prev, [product.id]: true }));
    onAddToCart?.(product);
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [product.id]: false }));
    }, 1400);
  };

  const filteredBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    if (!q) return config.availableBrands;
    return config.availableBrands.filter((b) => b.toLowerCase().includes(q));
  }, [config.availableBrands, brandSearch]);

  const filteredProducts = useMemo(() => {
    const q = topSearch.trim().toLowerCase();

    const list = config.products.filter((p) => {
      if (p.priceDh > maxPrice) return false;
      if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand)) {
        return false;
      }
      if (selectedBadge !== "all" && p.badge !== selectedBadge) return false;
      if (selectedFinish !== "all" && p.finish !== selectedFinish) return false;
      if (selectedSkinType !== "all" && p.skinType !== selectedSkinType) {
        return false;
      }
      if (q) {
        const hit =
          p.title.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.priceDh - b.priceDh);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.priceDh - a.priceDh);
    }
    return list;
  }, [
    config.products,
    maxPrice,
    selectedBrands,
    selectedBadge,
    selectedFinish,
    selectedSkinType,
    topSearch,
    sortBy,
  ]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);

  return (
    <div className="min-h-screen bg-white text-[#111827] flex flex-col">
      {/* شريط إعلاني علوي ناعم */}
      <div className="bg-[#F9E8EE] text-[#6B2148] text-[11px] font-medium py-1.5 px-4 text-center">
        Livraison rapide à Salé, Rabat et partout au Maroc • Paiement à la
        livraison (COD) disponible
      </div>

      {/* الهيدر الرئيسي */}
      <header className="sticky top-0 z-30 bg-white border-b border-zinc-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="text-xl sm:text-2xl font-black tracking-[0.22em] text-[#111827] uppercase shrink-0"
          >
            BEAUTYS
          </Link>

          <div className="flex items-center gap-2 bg-zinc-100 rounded-full px-4 py-2 w-full max-w-md border border-transparent focus-within:border-zinc-300 focus-within:bg-white">
            <Search size={15} className="text-zinc-400 shrink-0" />
            <input
              type="text"
              value={topSearch}
              onChange={(e) => setTopSearch(e.target.value)}
              placeholder="Rechercher un produit, une marque..."
              className="w-full bg-transparent text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-3 shrink-0 text-xs font-medium">
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-full border border-zinc-200 text-zinc-700 hover:bg-zinc-50"
            >
              Dashboard
            </Link>
            <Link
              href="/cart"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#111827] text-white font-semibold hover:bg-zinc-800"
            >
              <ShoppingBag size={14} />
              <span>Panier</span>
            </Link>
          </div>
        </div>

        {/* شريط التنقل بين الأقسام */}
        <nav className="border-t border-zinc-100 bg-white">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center gap-6 overflow-x-auto text-xs font-medium text-zinc-600">
            <Link
              href="/categories/maquillage"
              className="hover:text-[#9D2E6B] whitespace-nowrap font-semibold text-[#111827]"
            >
              Maquillage
            </Link>
            <Link
              href="/categories/maquillage/fonds-de-teint"
              className="hover:text-[#9D2E6B] whitespace-nowrap"
            >
              Fonds de teint
            </Link>
            <Link
              href="/categories/soins-visage"
              className="hover:text-[#9D2E6B] whitespace-nowrap"
            >
              Soins Visage
            </Link>
            <Link
              href="/categories/parfums"
              className="hover:text-[#9D2E6B] whitespace-nowrap"
            >
              Parfums
            </Link>
            <Link
              href="/categories/coffrets-cadeaux"
              className="hover:text-[#9D2E6B] whitespace-nowrap"
            >
              Coffrets &amp; Cadeaux
            </Link>
          </div>
        </nav>
      </header>

      {/* مسار التنقل + لافتة الفئة */}
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 space-y-4">
        <div className="flex items-center gap-2 text-[11px] text-zinc-400">
          <Link href="/" className="hover:text-zinc-700">
            Accueil
          </Link>
          {config.breadcrumbTrail.map((crumb) => (
            <React.Fragment key={crumb.href}>
              <span>/</span>
              <Link href={crumb.href} className="hover:text-zinc-700">
                {crumb.label}
              </Link>
            </React.Fragment>
          ))}
        </div>

        {/* بانر الفئة بلون وردي باستيل هادئ */}
        <section className="rounded-xl bg-[#F8E7EE] border border-[#F1D3E0] p-5 sm:p-6">
          <h1 className="text-xl sm:text-2xl font-bold text-[#111827]">
            {config.title}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-700 mt-1.5 max-w-4xl leading-relaxed">
            {config.bannerDescription}
          </p>
        </section>

        {/* شريط الفئات الفرعية السريعة */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {config.quickChips.map((chip) => (
            <Link
              key={chip.href}
              href={chip.href}
              className="px-3.5 py-1.5 rounded-full border border-zinc-200 bg-white hover:border-[#9D2E6B] hover:text-[#9D2E6B] text-[11px] font-medium text-zinc-700 whitespace-nowrap transition-colors"
            >
              {chip.label}
            </Link>
          ))}
        </div>
      </div>

      {/* الجسم الرئيسي: عمود الفلاتر (يسار) + شبكة المنتجات (يمين) */}
      <main className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-200 mb-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800">
            <SlidersHorizontal size={15} />
            <span>Filtres</span>
            <span className="text-zinc-400 font-normal">
              ({filteredProducts.length} produits)
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-zinc-500 hidden sm:inline">Trier par :</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-9 px-3 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 focus:outline-none"
            >
              <option value="featured">Meilleures ventes</option>
              <option value="price-asc">Prix : croissant</option>
              <option value="price-desc">Prix : décroissant</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* العمود الجانبي للفلاتر */}
          <aside className="lg:col-span-3 space-y-5 divide-y divide-zinc-200 text-xs">
            {/* فلتر الماركات */}
            <div className="pt-1 space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  setOpenFilters((prev) => ({ ...prev, brands: !prev.brands }))
                }
                className="w-full flex items-center justify-between font-bold text-zinc-900 py-1 cursor-pointer"
              >
                <span>Marques</span>
                {openFilters.brands ? (
                  <ChevronUp size={15} />
                ) : (
                  <ChevronDown size={15} />
                )}
              </button>

              {openFilters.brands && (
                <div className="space-y-2">
                  <div className="relative">
                    <input
                      type="text"
                      value={brandSearch}
                      onChange={(e) => setBrandSearch(e.target.value)}
                      placeholder="Rechercher une marque..."
                      className="w-full h-8 pl-2.5 pr-7 rounded-md border border-zinc-200 text-[11px] focus:outline-none"
                    />
                    <Search
                      size={12}
                      className="text-zinc-400 absolute right-2.5 top-2.5"
                    />
                  </div>

                  <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                    {filteredBrands.map((brand) => (
                      <label
                        key={brand}
                        className="flex items-center gap-2 text-zinc-700 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedBrands.includes(brand)}
                          onChange={() => toggleBrand(brand)}
                          className="rounded border-zinc-300 accent-[#9D2E6B]"
                        />
                        <span>{brand}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* فلتر السعر */}
            <div className="pt-4 space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  setOpenFilters((prev) => ({ ...prev, price: !prev.price }))
                }
                className="w-full flex items-center justify-between font-bold text-zinc-900 py-1 cursor-pointer"
              >
                <span>Prix</span>
                {openFilters.price ? (
                  <ChevronUp size={15} />
                ) : (
                  <ChevronDown size={15} />
                )}
              </button>

              {openFilters.price && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-zinc-500">
                    <span>Jusqu&apos;à</span>
                    <span className="font-bold text-zinc-900">
                      {maxPrice} DH
                    </span>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={1200}
                    step={50}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-[#9D2E6B] cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* فلتر الشارات */}
            <div className="pt-4 space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  setOpenFilters((prev) => ({ ...prev, badges: !prev.badges }))
                }
                className="w-full flex items-center justify-between font-bold text-zinc-900 py-1 cursor-pointer"
              >
                <span>Sélection</span>
                {openFilters.badges ? (
                  <ChevronUp size={15} />
                ) : (
                  <ChevronDown size={15} />
                )}
              </button>

              {openFilters.badges && (
                <div className="space-y-1.5">
                  {[
                    { val: "all", lbl: "Tous les produits" },
                    { val: "NEW", lbl: "Nouveautés (NEW)" },
                    { val: "EXCLUSIVITÉ", lbl: "Exclusivités" },
                    { val: "TOP", lbl: "Meilleures notes" },
                  ].map((opt) => (
                    <label
                      key={opt.val}
                      className="flex items-center gap-2 text-zinc-700 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="badgeFilter"
                        checked={selectedBadge === opt.val}
                        onChange={() => setSelectedBadge(opt.val)}
                        className="accent-[#9D2E6B]"
                      />
                      <span>{opt.lbl}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* فلتر الفيني */}
            <div className="pt-4 space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  setOpenFilters((prev) => ({ ...prev, finish: !prev.finish }))
                }
                className="w-full flex items-center justify-between font-bold text-zinc-900 py-1 cursor-pointer"
              >
                <span>Fini</span>
                {openFilters.finish ? (
                  <ChevronUp size={15} />
                ) : (
                  <ChevronDown size={15} />
                )}
              </button>

              {openFilters.finish && (
                <div className="space-y-1.5">
                  {[
                    { val: "all", lbl: "Tous les finis" },
                    { val: "Lumineux", lbl: "Lumineux / Glow" },
                    { val: "Mat", lbl: "Mat naturel" },
                    { val: "Velours", lbl: "Velours" },
                  ].map((opt) => (
                    <label
                      key={opt.val}
                      className="flex items-center gap-2 text-zinc-700 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="finishFilter"
                        checked={selectedFinish === opt.val}
                        onChange={() => setSelectedFinish(opt.val)}
                        className="accent-[#9D2E6B]"
                      />
                      <span>{opt.lbl}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* فلتر نوع البشرة */}
            <div className="pt-4 space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  setOpenFilters((prev) => ({
                    ...prev,
                    skinType: !prev.skinType,
                  }))
                }
                className="w-full flex items-center justify-between font-bold text-zinc-900 py-1 cursor-pointer"
              >
                <span>Type de peau</span>
                {openFilters.skinType ? (
                  <ChevronUp size={15} />
                ) : (
                  <ChevronDown size={15} />
                )}
              </button>

              {openFilters.skinType && (
                <div className="space-y-1.5">
                  {[
                    { val: "all", lbl: "Toutes peaux" },
                    { val: "Sèche", lbl: "Peaux sèches" },
                    { val: "Mixte à grasse", lbl: "Peaux mixtes à grasses" },
                    { val: "Sensible", lbl: "Peaux sensibles" },
                  ].map((opt) => (
                    <label
                      key={opt.val}
                      className="flex items-center gap-2 text-zinc-700 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="skinFilter"
                        checked={selectedSkinType === opt.val}
                        onChange={() => setSelectedSkinType(opt.val)}
                        className="accent-[#9D2E6B]"
                      />
                      <span>{opt.lbl}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* شبكة المنتجات */}
          <div className="lg:col-span-9 space-y-8">
            {visibleProducts.length === 0 ? (
              <div className="border border-zinc-200 rounded-xl p-10 text-center space-y-3">
                <p className="text-sm font-semibold text-zinc-800">
                  Aucun produit ne correspond à vos filtres actuels.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBrands([]);
                    setSelectedBadge("all");
                    setSelectedFinish("all");
                    setSelectedSkinType("all");
                    setMaxPrice(1200);
                    setTopSearch("");
                  }}
                  className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold cursor-pointer"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-7">
                {visibleProducts.map((product) => {
                  const isFav = Boolean(favorites[product.id]);
                  const isAdded = Boolean(addedIds[product.id]);

                  return (
                    <article
                      key={product.id}
                      className="group border border-zinc-200/80 rounded-xl p-4 bg-white flex flex-col justify-between hover:border-zinc-300 transition-colors"
                    >
                      <div className="space-y-3">
                        {/* شارة الحالة + زر المفضلة */}
                        <div className="flex items-center justify-between min-h-[22px]">
                          {product.badge ? (
                            <span
                              className={`px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase rounded ${
                                product.badge === "NEW"
                                  ? "bg-[#111827] text-white"
                                  : product.badge === "EXCLUSIVITÉ"
                                    ? "bg-[#F8E7EE] text-[#9D2E6B]"
                                    : "bg-zinc-100 text-zinc-800"
                              }`}
                            >
                              {product.badge}
                            </span>
                          ) : (
                            <span />
                          )}

                          <button
                            type="button"
                            onClick={() => toggleFavorite(product.id)}
                            aria-label="Ajouter aux favoris"
                            className="p-1 text-zinc-400 hover:text-[#9D2E6B] cursor-pointer"
                          >
                            <Heart
                              size={16}
                              fill={isFav ? "#9D2E6B" : "none"}
                              className={isFav ? "text-[#9D2E6B]" : ""}
                            />
                          </button>
                        </div>

                        {/* صورة المنتج */}
                        <div className="aspect-square rounded-lg bg-zinc-50 overflow-hidden flex items-center justify-center p-3">
                          <img
                            src={product.imageUrl}
                            alt={product.title}
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                          />
                        </div>

                        {/* معلومات المنتج */}
                        <div className="space-y-1">
                          <p className="text-[11px] font-extrabold uppercase tracking-wide text-zinc-900">
                            {product.brand}
                          </p>
                          <h2 className="text-xs font-semibold text-zinc-800 line-clamp-1">
                            {product.title}
                          </h2>
                          <p className="text-[11px] text-zinc-400 line-clamp-1">
                            {product.subtitle}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-0.5">
                          <span className="text-sm font-bold text-zinc-900">
                            {product.priceDh.toFixed(2)} DH
                          </span>
                          {product.shadesCount && (
                            <span className="text-[11px] text-zinc-400">
                              {product.shadesCount} teintes
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!product.inStock}
                        onClick={() => handleAdd(product)}
                        className="mt-4 w-full py-2 px-3 rounded-lg border border-zinc-900 text-xs font-semibold text-zinc-900 hover:bg-[#111827] hover:text-white transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {!product.inStock
                          ? "Indisponible"
                          : isAdded
                            ? "✓ Ajouté au panier"
                            : "Ajouter au panier"}
                      </button>
                    </article>
                  );
                })}
              </div>
            )}

            {/* زر عرض المزيد */}
            {filteredProducts.length > visibleCount && (
              <div className="pt-2 flex flex-col items-center gap-2">
                <p className="text-xs text-zinc-500">
                  Affichage de {visibleProducts.length} sur{" "}
                  {filteredProducts.length} produits
                </p>
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 6)}
                  className="px-6 py-2.5 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer"
                >
                  Afficher plus de produits
                </button>
              </div>
            )}
          </div>
        </div>

        {/* قسم شرح محتوى الصفحة (SEO & Buying Guide) كما في أسفل الصورتين */}
        <section className="mt-14 pt-10 border-t border-zinc-200 space-y-6 text-zinc-700 leading-relaxed">
          <div className="space-y-3">
            {config.guideIntroParagraphs.map((para, idx) => (
              <p key={idx} className="text-xs sm:text-sm text-zinc-600">
                {para}
              </p>
            ))}
          </div>

          <div className="space-y-6">
            {config.guideSections.map((sec) => (
              <div key={sec.heading} className="space-y-2.5">
                <h2 className="text-base sm:text-lg font-bold text-zinc-900">
                  {sec.heading}
                </h2>
                {sec.paragraphs.map((p, i) => (
                  <p key={i} className="text-xs sm:text-sm text-zinc-600">
                    {p}
                  </p>
                ))}
                {sec.bullets && sec.bullets.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-zinc-600">
                    {sec.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* شريط المزايا والفوتر الأسود الداكن */}
      <section className="border-t border-zinc-200 bg-zinc-50/70 py-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center text-xs">
          <div className="flex flex-col items-center gap-2">
            <Truck size={22} className="text-zinc-800" />
            <p className="font-bold text-zinc-900">Livraison Salé &amp; Rabat</p>
            <p className="text-[11px] text-zinc-500">
              Suivi rapide &amp; paiement à la livraison
            </p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <ShieldCheck size={22} className="text-zinc-800" />
            <p className="font-bold text-zinc-900">Marques Authentiques</p>
            <p className="text-[11px] text-zinc-500">
              Sélection rigoureuse de grandes marques
            </p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Sparkles size={22} className="text-zinc-800" />
            <p className="font-bold text-zinc-900">Conseils Beauté</p>
            <p className="text-[11px] text-zinc-500">
              Guides teint, soins et routines adaptés
            </p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <RotateCcw size={22} className="text-zinc-800" />
            <p className="font-bold text-zinc-900">Retours Simplifiés</p>
            <p className="text-[11px] text-zinc-500">
              Assistance client dédiée Beautys.ma
            </p>
          </div>
        </div>
      </section>

      <footer className="bg-[#111214] text-zinc-400 py-10 text-xs">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 sm:grid-cols-4 gap-8">
          <div className="space-y-2">
            <p className="text-white font-bold uppercase tracking-wider text-[11px]">
              Beautys.ma
            </p>
            <p className="text-[11px] text-zinc-400">
              Boutique beauté en ligne à Salé &amp; Rabat.
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-white font-bold uppercase tracking-wider text-[11px]">
              Catégories
            </p>
            <ul className="space-y-1.5 text-[11px]">
              <li>
                <Link
                  href="/categories/maquillage"
                  className="hover:text-white"
                >
                  Maquillage
                </Link>
              </li>
              <li>
                <Link
                  href="/categories/maquillage/fonds-de-teint"
                  className="hover:text-white"
                >
                  Fonds de teint
                </Link>
              </li>
              <li>
                <Link
                  href="/categories/soins-visage"
                  className="hover:text-white"
                >
                  Soins Visage
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="text-white font-bold uppercase tracking-wider text-[11px]">
              Administration
            </p>
            <ul className="space-y-1.5 text-[11px]">
              <li>
                <Link href="/admin" className="hover:text-white">
                  Tableau de bord
                </Link>
              </li>
              <li>
                <Link href="/admin/products" className="hover:text-white">
                  Produits
                </Link>
              </li>
              <li>
                <Link href="/admin/orders" className="hover:text-white">
                  Commandes
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="text-white font-bold uppercase tracking-wider text-[11px]">
              Contact
            </p>
            <p className="text-[11px]">contact@beautys.ma</p>
            <p className="text-[11px]">Salé / Rabat, Maroc</p>
          </div>
        </div>
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-6 border-t border-white/10 text-[11px] text-zinc-500 flex justify-between">
          <span>© 2026 Beautys.ma. Tous droits réservés.</span>
          <span>MAD (DH)</span>
        </div>
      </footer>
    </div>
  );
}

