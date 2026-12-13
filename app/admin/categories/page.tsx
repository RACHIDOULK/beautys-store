"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

interface CategoryCardItem {
  id: string;
  name: string;
  slug: string;
  productCount: number;
  revenue: number;
  status: "active" | "hidden";
  icon: string;
  badgeBg: string;
  badgeText: string;
}

const CARD_THEMES = [
  { icon: "💄", badgeBg: "bg-indigo-50/90", badgeText: "text-indigo-600" },
  { icon: "👜", badgeBg: "bg-pink-50/90", badgeText: "text-pink-600" },
  { icon: "✨", badgeBg: "bg-emerald-50/90", badgeText: "text-emerald-600" },
  { icon: "🧴", badgeBg: "bg-amber-50/90", badgeText: "text-amber-600" },
  { icon: "🌸", badgeBg: "bg-rose-50/90", badgeText: "text-rose-600" },
  { icon: "💎", badgeBg: "bg-purple-50/90", badgeText: "text-purple-600" },
  { icon: "🌿", badgeBg: "bg-sky-50/90", badgeText: "text-sky-600" },
  { icon: "☀️", badgeBg: "bg-teal-50/90", badgeText: "text-teal-600" },
];

const INITIAL_BEAUTYS_CATEGORIES: Array<{
  name: string;
  slug: string;
  status: "active" | "hidden";
}> = [
  { name: "Maquillage", slug: "maquillage", status: "active" },
  { name: "Parfum", slug: "parfum", status: "active" },
  { name: "Soin Visage", slug: "soin-visage", status: "active" },
  { name: "Corps & Bain", slug: "corps-bain", status: "active" },
  { name: "Cheveux", slug: "cheveux", status: "active" },
  { name: "Korean Beauty", slug: "korean-beauty", status: "active" },
  { name: "Coffrets & Cadeaux", slug: "coffrets-cadeaux", status: "hidden" },
  { name: "Accessoires Beauté", slug: "accessoires-beaute", status: "active" },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryCardItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalSearch, setGlobalSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "hidden">(
    "all"
  );

  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newStatus, setNewStatus] = useState<"active" | "hidden">("active");

  const [selectedCategory, setSelectedCategory] =
    useState<CategoryCardItem | null>(null);

  useEffect(() => {
    async function loadCategories() {
      setLoading(true);
      const { data: productsData } = await supabase
        .from("products")
        .select("id, category, price, sales_count");

      const prodList =
        (productsData as Array<{
          id: string;
          category?: string | null;
          price?: number | null;
          sales_count?: number | null;
        }>) || [];

      const map = new Map<string, CategoryCardItem>();

      INITIAL_BEAUTYS_CATEGORIES.forEach((base, idx) => {
        const theme = CARD_THEMES[idx % CARD_THEMES.length];
        map.set(base.name.toLowerCase(), {
          id: `cat-${base.slug}`,
          name: base.name,
          slug: base.slug,
          productCount: 0,
          revenue: 0,
          status: base.status,
          icon: theme.icon,
          badgeBg: theme.badgeBg,
          badgeText: theme.badgeText,
        });
      });

      for (const p of prodList) {
        const rawCat = (p.category || "").trim();
        if (!rawCat) continue;
        const key = rawCat.toLowerCase();
        const estRev =
          Number(p.price || 0) * Math.max(1, Number(p.sales_count || 1));

        if (map.has(key)) {
          const item = map.get(key)!;
          item.productCount += 1;
          item.revenue += estRev;
        } else {
          const idx = map.size;
          const theme = CARD_THEMES[idx % CARD_THEMES.length];
          map.set(key, {
            id: `cat-${slugify(rawCat)}-${idx}`,
            name: rawCat,
            slug: slugify(rawCat),
            productCount: 1,
            revenue: estRev,
            status: "active",
            icon: theme.icon,
            badgeBg: theme.badgeBg,
            badgeText: theme.badgeText,
          });
        }
      }

      setCategories(Array.from(map.values()));
      setLoading(false);
    }

    loadCategories();
  }, []);

  const stats = useMemo(() => {
    const total = categories.length;
    const active = categories.filter((c) => c.status === "active").length;
    const activePct = total > 0 ? Math.round((active / total) * 100) : 0;

    const categorizedProducts = categories.reduce(
      (sum, c) => sum + c.productCount,
      0
    );
    const totalProductsAll = Math.max(categorizedProducts, categorizedProducts);
    const coveragePct =
      totalProductsAll > 0
        ? Math.round((categorizedProducts / totalProductsAll) * 100)
        : 0;

    const sortedByCount = [...categories].sort(
      (a, b) => b.productCount - a.productCount
    );
    const topCat = sortedByCount[0];
    const totalRev = categories.reduce((s, c) => s + c.revenue, 0);
    const topSharePct =
      topCat && totalRev > 0
        ? Math.round((topCat.revenue / totalRev) * 100)
        : topCat && categorizedProducts > 0
        ? Math.round((topCat.productCount / categorizedProducts) * 100)
        : 0;

    return {
      total,
      active,
      activePct,
      categorizedProducts,
      totalProductsAll,
      coveragePct,
      topCategoryName: topCat ? topCat.name : "Maquillage",
      topSharePct,
    };
  }, [categories]);

  const filteredCategories = useMemo(() => {
    const q = `${searchQuery} ${globalSearch}`.trim().toLowerCase();
    return categories.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (q) {
        return (
          c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [categories, searchQuery, globalSearch, statusFilter]);

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const theme = CARD_THEMES[categories.length % CARD_THEMES.length];
    const created: CategoryCardItem = {
      id: `cat-${Date.now()}`,
      name: newName.trim(),
      slug: slugify(newName.trim()),
      productCount: 0,
      revenue: 0,
      status: newStatus,
      icon: theme.icon,
      badgeBg: theme.badgeBg,
      badgeText: theme.badgeText,
    };
    setCategories((prev) => [...prev, created]);
    setNewName("");
    setNewStatus("active");
    setIsNewModalOpen(false);
  };

  const handleToggleStatus = (id: string) => {
    setCategories((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, status: c.status === "active" ? "hidden" : "active" }
          : c
      )
    );
    setSelectedCategory((prev) =>
      prev && prev.id === id
        ? { ...prev, status: prev.status === "active" ? "hidden" : "active" }
        : prev
    );
  };

  const handleExportCsv = () => {
    const rows = filteredCategories.map((c) => [
      c.name,
      c.slug,
      c.productCount,
      c.status,
    ]);
    const csv =
      "data:text/csv;charset=utf-8," +
      [
        "Category,Slug,Products,Status",
        ...rows.map((r) =>
          r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute("download", "beautys-categories.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen w-full bg-[#F7F8FA] text-slate-900 flex">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        {/* الشريط العلوي */}
        <header className="bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-slate-100/90 border border-slate-200/60 rounded-lg px-3 py-1.5 w-full max-w-xs">
            <span className="text-xs text-slate-400">🔍</span>
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search anything..."
              className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
            <span className="text-[10px] text-slate-400 bg-white px-1.5 py-0.5 rounded border border-slate-200">
              /
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <span>🛍️</span>
              <span>Beautys Store</span>
            </Link>
            <div className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
              R
            </div>
          </div>
        </header>

        {/* محتوى صفحة Categories */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* العنوان وزر Export CSV و + New category */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Categories
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Organize your catalog into browsable categories.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <span>↓</span>
                <span>Export CSV</span>
              </button>

              <button
                type="button"
                onClick={() => setIsNewModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>+</span>
                <span>New category</span>
              </button>
            </div>
          </div>

          {/* 4 بطاقات إحصائيات علوية */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Total categories
                </span>
                <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                  ☰
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : stats.total}
              </p>
              <p className="text-[11px] font-semibold text-emerald-600 mt-2">
                +1 this month
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Active categories
                </span>
                <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-bold">
                  ✓
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : stats.active}
              </p>
              <p className="text-[11px] font-semibold text-emerald-600 mt-2">
                {stats.activePct}% of total
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Products categorized
                </span>
                <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center text-xs font-bold">
                  📦
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading
                  ? "..."
                  : `${stats.categorizedProducts} / ${stats.totalProductsAll}`}
              </p>
              <p className="text-[11px] font-medium text-slate-400 mt-2">
                {stats.coveragePct}% coverage
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Top category
                </span>
                <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                  🏆
                </span>
              </div>
              <p className="text-xl font-bold text-slate-900 mt-2 truncate">
                {loading ? "..." : stats.topCategoryName}
              </p>
              <p className="text-[11px] font-semibold text-emerald-600 mt-2">
                {stats.topSharePct}% of catalog
              </p>
            </div>
          </section>

          {/* الحاوية البيضاء: شريط البحث والفلترة + شبكة البطاقات (4 أعمدة) */}
          <section className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 w-full sm:w-56">
                <span className="text-xs text-slate-400">🔍</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search categories..."
                  className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as "all" | "active" | "hidden"
                  )
                }
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="hidden">Hidden</option>
              </select>
            </div>

            {loading ? (
              <p className="py-12 text-center text-xs text-slate-500">
                Loading categories...
              </p>
            ) : filteredCategories.length === 0 ? (
              <p className="py-12 text-center text-xs text-slate-500">
                No categories match your search.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {filteredCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className="group bg-white border border-slate-200/80 hover:border-slate-300 rounded-xl p-6 flex flex-col items-center justify-center text-center transition-all cursor-pointer"
                  >
                    <div
                      className={`w-11 h-11 rounded-xl ${cat.badgeBg} ${cat.badgeText} flex items-center justify-center text-lg mb-3.5`}
                    >
                      {cat.icon}
                    </div>

                    <h2 className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                      {cat.name}
                    </h2>

                    <p className="text-xs text-slate-400 mt-1">
                      {cat.productCount}{" "}
                      {cat.productCount === 1 ? "product" : "products"}
                    </p>

                    <div className="mt-3.5">
                      {cat.status === "active" ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                          Hidden
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="pt-1 text-xs text-slate-400">
              Showing {filteredCategories.length} of {categories.length}{" "}
              categories
            </div>
          </section>
        </main>

        {/* الفوتر السفلي */}
        <footer className="px-4 sm:px-6 lg:px-8 py-4 border-t border-slate-200/70 bg-white/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>© 2026 Beautys.ma. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-slate-600">
              Storefront
            </Link>
            <Link href="/admin/products" className="hover:text-slate-600">
              Products
            </Link>
          </div>
        </footer>
      </div>

      {/* نافذة إضافة تصنيف جديد (+ New category) */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCategory}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                New category
              </h2>
              <button
                type="button"
                onClick={() => setIsNewModalOpen(false)}
                className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Category name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex: Sérums & Huiles"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) =>
                    setNewStatus(e.target.value as "active" | "hidden")
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 bg-white"
                >
                  <option value="active">Active</option>
                  <option value="hidden">Hidden</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsNewModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Create category
              </button>
            </div>
          </form>
        </div>
      )}

      {/* نافذة تفاصيل وتبديل حالة التصنيف عند النقر على البطاقة */}
      {selectedCategory && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-sm w-full p-6 space-y-4 text-center">
            <div
              className={`w-12 h-12 rounded-xl ${selectedCategory.badgeBg} ${selectedCategory.badgeText} flex items-center justify-center text-xl mx-auto`}
            >
              {selectedCategory.icon}
            </div>

            <div>
              <h2 className="text-base font-bold text-slate-900">
                {selectedCategory.name}
              </h2>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                /{selectedCategory.slug} • {selectedCategory.productCount}{" "}
                products
              </p>
            </div>

            <div className="pt-2 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => handleToggleStatus(selectedCategory.id)}
                className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Switch to{" "}
                {selectedCategory.status === "active" ? "Hidden" : "Active"}
              </button>
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
