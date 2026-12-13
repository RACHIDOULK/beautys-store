"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  productCount: number;
  revenue: number;
  status: "active" | "hidden";
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const DEFAULT_BEAUTYS_CATEGORIES: Omit<CategoryRow, "productCount" | "revenue">[] = [
  {
    id: "cat-1",
    name: "Maquillage",
    slug: "maquillage",
    description: "Teint, yeux, lèvres et accessoires de maquillage.",
    status: "active",
  },
  {
    id: "cat-2",
    name: "Parfum",
    slug: "parfum",
    description: "Parfums femme, homme et coffrets cadeaux.",
    status: "active",
  },
  {
    id: "cat-3",
    name: "Soin Visage",
    slug: "soin-visage",
    description: "Sérums, crèmes hydratantes, nettoyants et protection solaire.",
    status: "active",
  },
  {
    id: "cat-4",
    name: "Corps & Bain",
    slug: "corps-bain",
    description: "Gommages, laits corporels, gels douche et soins mains.",
    status: "active",
  },
  {
    id: "cat-5",
    name: "Cheveux",
    slug: "cheveux",
    description: "Shampoings, masques réparateurs, huiles et sérums capillaires.",
    status: "active",
  },
  {
    id: "cat-6",
    name: "Korean Beauty",
    slug: "korean-beauty",
    description: "Sélection K-Beauty authentique et routines coréennes.",
    status: "active",
  },
];

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalSearch, setGlobalSearch] = useState("");
  const [catSearch, setCatSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "active" | "hidden">("all");
  const [sortOrder, setSortOrder] = useState<"products_desc" | "name_asc" | "revenue_desc">("products_desc");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newStatus, setNewStatus] = useState<"active" | "hidden">("active");

  const [editingCategory, setEditingCategory] = useState<CategoryRow | null>(null);

  useEffect(() => {
    async function loadCategoriesFromProducts() {
      setLoading(true);
      const { data: productsData } = await supabase
        .from("products")
        .select("id, category, price, sales_count");

      const prodList = (productsData as Array<{
        id: string;
        category?: string | null;
        price?: number | null;
        sales_count?: number | null;
      }>) || [];

      const map = new Map<string, CategoryRow>();

      for (const base of DEFAULT_BEAUTYS_CATEGORIES) {
        map.set(base.name.toLowerCase(), {
          ...base,
          productCount: 0,
          revenue: 0,
        });
      }

      for (const p of prodList) {
        const rawCat = (p.category || "Soin Visage").trim();
        const key = rawCat.toLowerCase();
        const estRev =
          Number(p.price || 0) * Math.max(1, Number(p.sales_count || 1));

        if (map.has(key)) {
          const existing = map.get(key)!;
          existing.productCount += 1;
          existing.revenue += estRev;
        } else {
          map.set(key, {
            id: `cat-${slugify(rawCat)}`,
            name: rawCat,
            slug: slugify(rawCat),
            description: `Produits de la catégorie ${rawCat} sur Beautys.ma.`,
            productCount: 1,
            revenue: estRev,
            status: "active",
          });
        }
      }

      setCategories(Array.from(map.values()));
      setLoading(false);
    }

    loadCategoriesFromProducts();
  }, []);

  const stats = useMemo(() => {
    const total = categories.length;
    const active = categories.filter((c) => c.status === "active").length;
    const hidden = categories.filter((c) => c.status === "hidden").length;
    const totalProducts = categories.reduce((s, c) => s + c.productCount, 0);
    const topCategory = [...categories].sort(
      (a, b) => b.productCount - a.productCount
    )[0];

    return {
      total,
      active,
      hidden,
      totalProducts,
      topCategoryName: topCategory ? topCategory.name : "Soin Visage",
    };
  }, [categories]);

  const filteredCategories = useMemo(() => {
    const q = `${catSearch} ${globalSearch}`.trim().toLowerCase();

    const list = categories.filter((c) => {
      if (activeTab !== "all" && c.status !== activeTab) return false;
      if (q) {
        const match =
          c.name.toLowerCase().includes(q) ||
          c.slug.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortOrder === "name_asc") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortOrder === "revenue_desc") {
      sorted.sort((a, b) => b.revenue - a.revenue);
    } else {
      sorted.sort((a, b) => b.productCount - a.productCount);
    }
    return sorted;
  }, [categories, catSearch, globalSearch, activeTab, sortOrder]);

  const allSelected =
    filteredCategories.length > 0 &&
    filteredCategories.every((c) => selectedIds.includes(c.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredCategories.map((c) => c.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const created: CategoryRow = {
      id: `cat-${Date.now()}`,
      name: newName.trim(),
      slug: slugify(newName.trim()),
      description:
        newDesc.trim() || `Collection ${newName.trim()} sur Beautys.ma.`,
      productCount: 0,
      revenue: 0,
      status: newStatus,
    };

    setCategories((prev) => [created, ...prev]);
    setNewName("");
    setNewDesc("");
    setNewStatus("active");
    setIsAddModalOpen(false);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;

    const oldItem = categories.find((c) => c.id === editingCategory.id);
    if (oldItem && oldItem.name !== editingCategory.name) {
      await supabase
        .from("products")
        .update({ category: editingCategory.name })
        .eq("category", oldItem.name);
    }

    setCategories((prev) =>
      prev.map((c) =>
        c.id === editingCategory.id
          ? {
              ...editingCategory,
              slug: slugify(editingCategory.name),
            }
          : c
      )
    );
    setEditingCategory(null);
  };

  const handleExportCsv = () => {
    const rows = filteredCategories.map((c) => [
      c.name,
      c.slug,
      c.productCount,
      `${c.revenue.toFixed(2)} DH`,
      c.status,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        "Category,Slug,Products,Estimated Revenue,Status",
        ...rows.map((r) =>
          r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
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
          {/* العنوان والأزرار */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Categories
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Organize your beauty catalog into clear collections and navigation groups.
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
                onClick={() => setIsAddModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>+</span>
                <span>Add category</span>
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
                <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold">
                  🗂️
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : stats.total}
              </p>
              <p className="text-[11px] font-semibold text-emerald-600 mt-2">
                Storefront taxonomy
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
                Visible in navigation
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Categorized products
                </span>
                <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center text-xs font-bold">
                  🧴
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : stats.totalProducts}
              </p>
              <p className="text-[11px] font-medium text-slate-400 mt-2">
                Across all collections
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Top category
                </span>
                <span className="w-8 h-8 rounded-lg bg-pink-50 text-[#9D2E6B] flex items-center justify-center text-xs font-bold">
                  ★
                </span>
              </div>
              <p className="text-xl font-bold text-slate-900 mt-2 truncate">
                {loading ? "..." : stats.topCategoryName}
              </p>
              <p className="text-[11px] font-semibold text-[#9D2E6B] mt-2">
                Highest product count
              </p>
            </div>
          </section>

          {/* الحاوية الرئيسية للتبويبات والبحث والجدول */}
          <section className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: "all" as const, label: "All", count: stats.total },
                { key: "active" as const, label: "Active", count: stats.active },
                { key: "hidden" as const, label: "Hidden", count: stats.hidden },
              ].map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[#111827] text-white"
                        : "bg-transparent text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                        isActive
                          ? "bg-white/15 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 w-full sm:w-72">
                <span className="text-xs text-slate-400">🔍</span>
                <input
                  type="text"
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                  placeholder="Search by category name or slug"
                  className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <select
                value={sortOrder}
                onChange={(e) =>
                  setSortOrder(
                    e.target.value as "products_desc" | "name_asc" | "revenue_desc"
                  )
                }
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="products_desc">Most products</option>
                <option value="name_asc">Name: A to Z</option>
                <option value="revenue_desc">Highest revenue</option>
              </select>
            </div>

            <div className="overflow-x-auto border border-slate-200/70 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 pl-4 pr-2 w-10">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleSelectAll}
                        className="rounded border-slate-300 cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Slug</th>
                    <th className="py-3 px-3">Products</th>
                    <th className="py-3 px-3">Est. Value</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-2 pr-4 text-right"></th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 text-xs">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-slate-500"
                      >
                        Loading categories...
                      </td>
                    </tr>
                  ) : filteredCategories.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-slate-500"
                      >
                        No categories found.
                      </td>
                    </tr>
                  ) : (
                    filteredCategories.map((cat) => (
                      <tr
                        key={cat.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3.5 pl-4 pr-2">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(cat.id)}
                            onChange={() => toggleSelectOne(cat.id)}
                            className="rounded border-slate-300 cursor-pointer"
                          />
                        </td>

                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-pink-50 border border-pink-100 text-[#9D2E6B] font-bold text-xs flex items-center justify-center shrink-0">
                              {cat.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setEditingCategory(cat)}
                                className="font-semibold text-indigo-600 hover:underline cursor-pointer text-left"
                              >
                                {cat.name}
                              </button>
                              <p className="text-[11px] text-slate-400 truncate max-w-[260px] mt-0.5">
                                {cat.description}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 font-mono text-[11px] text-slate-500">
                          /{cat.slug}
                        </td>

                        <td className="py-3.5 px-3 font-semibold text-slate-800">
                          {cat.productCount}{" "}
                          {cat.productCount === 1 ? "product" : "products"}
                        </td>

                        <td className="py-3.5 px-3 font-bold text-slate-900">
                          {cat.revenue.toLocaleString()} DH
                        </td>

                        <td className="py-3.5 px-3">
                          {cat.status === "active" ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                              Hidden
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 pl-2 pr-4 text-right">
                          <button
                            type="button"
                            onClick={() => setEditingCategory(cat)}
                            title="Edit category"
                            className="w-7 h-7 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 inline-flex items-center justify-center text-xs cursor-pointer"
                          >
                            👁
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
              <p>
                Showing{" "}
                <span className="font-semibold text-slate-800">
                  {filteredCategories.length}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-800">
                  {categories.length}
                </span>{" "}
                categories
              </p>
            </div>
          </section>
        </main>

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

      {/* نافذة إضافة تصنيف جديد */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddCategory}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                Add new category
              </h2>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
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
                  placeholder="Ex: Protection Solaire"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Description courte de la catégorie..."
                  className="w-full p-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Visibility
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
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Save category
              </button>
            </div>
          </form>
        </div>
      )}

      {/* نافذة تعديل التصنيف */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                Edit category
              </h2>
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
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
                  value={editingCategory.name}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      name: e.target.value,
                    })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editingCategory.description}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      description: e.target.value,
                    })
                  }
                  className="w-full p-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Visibility
                </label>
                <select
                  value={editingCategory.status}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      status: e.target.value as "active" | "hidden",
                    })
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
                onClick={() => setEditingCategory(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Update category
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
