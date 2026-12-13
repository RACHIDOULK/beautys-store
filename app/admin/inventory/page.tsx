"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

interface DbInventoryProduct {
  id: string;
  title?: string | null;
  name?: string | null;
  sku?: string | null;
  category?: string | null;
  stock?: number | null;
  reserved?: number | null;
  reorder_at?: number | null;
  images?: string[] | string | null;
}

type InventoryTab =
  | "all"
  | "in_stock"
  | "low_stock"
  | "out_of_stock"
  | "backordered";

function getTitle(p: DbInventoryProduct): string {
  return (p.title || p.name || "Produit Beautys").trim();
}

function getFirstImage(images: DbInventoryProduct["images"]): string | null {
  if (!images) return null;
  if (Array.isArray(images) && images.length > 0 && typeof images[0] === "string") {
    return images[0];
  }
  if (typeof images === "string") {
    try {
      const parsed = JSON.parse(images);
      if (Array.isArray(parsed) && typeof parsed[0] === "string") {
        return parsed[0];
      }
    } catch {
      if (images.startsWith("http") || images.startsWith("/")) return images;
    }
  }
  return null;
}

function getSku(p: DbInventoryProduct): string {
  if (p.sku && p.sku.trim()) return p.sku.trim();
  const prefix =
    (p.category || "BT")
      .replace(/[^a-zA-Z]/g, "")
      .slice(0, 2)
      .toUpperCase() || "BT";
  const digits = p.id.replace(/[^0-9]/g, "").slice(0, 4).padEnd(4, "0");
  return `SKU ${prefix}-${digits}`;
}

function getInventoryStatus(
  inStock: number,
  reserved: number,
  reorderAt: number
): "in_stock" | "low_stock" | "out_of_stock" | "backordered" {
  const available = inStock - reserved;
  if (available < 0) return "backordered";
  if (inStock <= 0 || available === 0) return "out_of_stock";
  if (inStock <= reorderAt || available <= reorderAt) return "low_stock";
  return "in_stock";
}

export default function AdminInventoryPage() {
  const [items, setItems] = useState<DbInventoryProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalSearch, setGlobalSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<InventoryTab>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [targetProductId, setTargetProductId] = useState<string>("");
  const [adjustMode, setAdjustMode] = useState<"set" | "add" | "subtract">("set");
  const [adjustQty, setAdjustQty] = useState<string>("0");
  const [adjustReserved, setAdjustReserved] = useState<string>("0");
  const [adjustReorderAt, setAdjustReorderAt] = useState<string>("15");
  const [savingAdjust, setSavingAdjust] = useState(false);

  const fetchInventory = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("products")
      .select("id, title, name, sku, category, stock, reserved, reorder_at, images")
      .order("created_at", { ascending: false });

    const rows = (data as DbInventoryProduct[]) || [];
    setItems(rows);
    if (rows.length > 0 && !targetProductId) {
      setTargetProductId(rows[0].id);
      setAdjustQty(String(rows[0].stock ?? 0));
      setAdjustReserved(String(rows[0].reserved ?? 0));
      setAdjustReorderAt(String(rows[0].reorder_at ?? 15));
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchInventory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const it of items) {
      if (it.category && it.category.trim()) {
        set.add(it.category.trim());
      }
    }
    return Array.from(set);
  }, [items]);

  const enriched = useMemo(() => {
    return items.map((p) => {
      const inStock = Number(p.stock ?? 0);
      const reserved = Number(p.reserved ?? 0);
      const reorderAt = Number(p.reorder_at ?? 15);
      const available = inStock - reserved;
      const status = getInventoryStatus(inStock, reserved, reorderAt);
      return {
        ...p,
        inStock,
        reserved,
        reorderAt,
        available,
        status,
      };
    });
  }, [items]);

  const counts = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;
    let backordered = 0;

    for (const row of enriched) {
      if (row.status === "in_stock") inStock += 1;
      else if (row.status === "low_stock") lowStock += 1;
      else if (row.status === "out_of_stock") outOfStock += 1;
      else if (row.status === "backordered") backordered += 1;
    }

    const total = enriched.length;
    const inStockPct = total > 0 ? Math.round((inStock / total) * 100) : 0;

    return {
      all: total,
      inStock,
      lowStock,
      outOfStock,
      backordered,
      inStockPct,
    };
  }, [enriched]);

  const filteredRows = useMemo(() => {
    const q = `${searchQuery} ${globalSearch}`.trim().toLowerCase();
    return enriched.filter((row) => {
      if (activeTab !== "all" && row.status !== activeTab) return false;
      if (
        categoryFilter !== "all" &&
        (row.category || "").toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const title = getTitle(row).toLowerCase();
        const sku = getSku(row).toLowerCase();
        const cat = (row.category || "").toLowerCase();
        if (!title.includes(q) && !sku.includes(q) && !cat.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [enriched, searchQuery, globalSearch, activeTab, categoryFilter]);

  const allSelected =
    filteredRows.length > 0 &&
    filteredRows.every((r) => selectedIds.includes(r.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !filteredRows.some((r) => r.id === id))
      );
    } else {
      const next = filteredRows.map((r) => r.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...next])));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectTargetProduct = (id: string) => {
    setTargetProductId(id);
    const found = enriched.find((r) => r.id === id);
    if (found) {
      setAdjustQty(String(found.inStock));
      setAdjustReserved(String(found.reserved));
      setAdjustReorderAt(String(found.reorderAt));
    }
  };

  const handleApplyAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = enriched.find((r) => r.id === targetProductId);
    if (!target) return;

    setSavingAdjust(true);
    const qtyNum = Number(adjustQty || 0);
    const resNum = Number(adjustReserved || 0);
    const reorderNum = Number(adjustReorderAt || 15);

    let nextStock = target.inStock;
    if (adjustMode === "set") nextStock = qtyNum;
    else if (adjustMode === "add") nextStock = target.inStock + qtyNum;
    else if (adjustMode === "subtract") nextStock = target.inStock - qtyNum;

    await supabase
      .from("products")
      .update({
        stock: nextStock,
        reserved: resNum,
        reorder_at: reorderNum,
      })
      .eq("id", target.id);

    setItems((prev) =>
      prev.map((p) =>
        p.id === target.id
          ? { ...p, stock: nextStock, reserved: resNum, reorder_at: reorderNum }
          : p
      )
    );
    setSavingAdjust(false);
    setIsAdjustOpen(false);
  };

  const handleExportCsv = () => {
    const rows = filteredRows.map((r) => [
      getSku(r),
      getTitle(r),
      r.category || "",
      r.inStock,
      r.reserved,
      r.available,
      r.reorderAt,
      r.status,
    ]);
    const csv =
      "data:text/csv;charset=utf-8," +
      [
        "SKU,Product,Category,In stock,Reserved,Available,Reorder at,Status",
        ...rows.map((row) =>
          row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute("download", "beautys-inventory.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStatusBadge = (
    status: "in_stock" | "low_stock" | "out_of_stock" | "backordered"
  ) => {
    if (status === "in_stock") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          In stock
        </span>
      );
    }
    if (status === "low_stock") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/80">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          Low stock
        </span>
      );
    }
    if (status === "out_of_stock") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200/80">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          Out of stock
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50/80 text-amber-800 border border-amber-200/80">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
        Backordered
      </span>
    );
  };

  const tabs: { key: InventoryTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "in_stock", label: "In stock", count: counts.inStock },
    { key: "low_stock", label: "Low stock", count: counts.lowStock },
    { key: "out_of_stock", label: "Out of stock", count: counts.outOfStock },
    { key: "backordered", label: "Backordered", count: counts.backordered },
  ];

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

        {/* محتوى صفحة Inventory */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* العنوان وزر Export CSV و + Adjust stock */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Inventory
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Track stock levels across your entire catalog.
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
                onClick={() => setIsAdjustOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>+</span>
                <span>Adjust stock</span>
              </button>
            </div>
          </div>

          {/* 4 بطاقات إحصائيات علوية */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Total SKUs
                </span>
                <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                  ▦
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : counts.all}
              </p>
              <p className="text-[11px] font-medium text-slate-400 mt-2">
                Across {Math.max(1, categories.length)} categories
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  In stock
                </span>
                <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-bold">
                  ✓
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : counts.inStock}
              </p>
              <p className="text-[11px] font-semibold text-emerald-600 mt-2">
                {counts.inStockPct}% of catalog
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Low stock
                </span>
                <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center text-xs font-bold">
                  ⚠️
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : counts.lowStock}
              </p>
              <p className="text-[11px] font-semibold text-rose-500 mt-2">
                Below reorder point
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Out of stock
                </span>
                <span className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center text-xs font-bold">
                  ⊗
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : counts.outOfStock}
              </p>
              <p className="text-[11px] font-semibold text-rose-500 mt-2">
                Hidden from store
              </p>
            </div>
          </section>

          {/* الحاوية الرئيسية للتبويبات والبحث والجدول */}
          <section className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 space-y-4">
            {/* تبويبات المخزون */}
            <div className="flex flex-wrap items-center gap-2">
              {tabs.map((tab) => {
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

            {/* شريط البحث وفلترة التصنيف */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 w-full sm:w-56">
                <span className="text-xs text-slate-400">🔍</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by product or SKU.."
                  className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="all">All categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* جدول المخزون */}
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
                    <th className="py-3 px-3">Product</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">In stock</th>
                    <th className="py-3 px-3">Reserved</th>
                    <th className="py-3 px-3">Available</th>
                    <th className="py-3 px-3">Reorder at</th>
                    <th className="py-3 px-3">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 text-xs">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center text-slate-500"
                      >
                        Loading inventory...
                      </td>
                    </tr>
                  ) : filteredRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center text-slate-500"
                      >
                        No inventory items found.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row) => {
                      const title = getTitle(row);
                      const imgUrl = getFirstImage(row.images);

                      return (
                        <tr
                          key={row.id}
                          onClick={() => {
                            handleSelectTargetProduct(row.id);
                            setIsAdjustOpen(true);
                          }}
                          className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                        >
                          <td
                            className="py-3.5 pl-4 pr-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(row.id)}
                              onChange={() => toggleSelectOne(row.id)}
                              className="rounded border-slate-300 cursor-pointer"
                            />
                          </td>

                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200/70 flex items-center justify-center shrink-0 overflow-hidden">
                                {imgUrl ? (
                                  <img
                                    src={imgUrl}
                                    alt={title}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span className="text-xs font-bold text-slate-600">
                                    {title.slice(0, 2).toUpperCase()}
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 truncate max-w-[240px]">
                                  {title}
                                </p>
                                <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                                  {getSku(row)}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                            {row.category || "Soin Visage"}
                          </td>

                          <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                            {row.inStock}
                          </td>

                          <td className="py-3.5 px-3 text-slate-500 whitespace-nowrap">
                            {row.reserved}
                          </td>

                          <td className="py-3.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                            {row.available}
                          </td>

                          <td className="py-3.5 px-3 text-slate-500 whitespace-nowrap">
                            {row.reorderAt}
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            {renderStatusBadge(row.status)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="pt-1 text-xs text-slate-400">
              Showing {filteredRows.length} of {enriched.length} items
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

      {/* نافذة تعديل المخزون (+ Adjust stock) */}
      {isAdjustOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleApplyAdjustment}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                Adjust stock
              </h2>
              <button
                type="button"
                onClick={() => setIsAdjustOpen(false)}
                className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Product / SKU
                </label>
                <select
                  value={targetProductId}
                  onChange={(e) => handleSelectTargetProduct(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 bg-white"
                >
                  {enriched.map((r) => (
                    <option key={r.id} value={r.id}>
                      {getTitle(r)} ({getSku(r)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Adjustment mode
                  </label>
                  <select
                    value={adjustMode}
                    onChange={(e) =>
                      setAdjustMode(
                        e.target.value as "set" | "add" | "subtract"
                      )
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 bg-white"
                  >
                    <option value="set">Set exact stock</option>
                    <option value="add">Add quantity (+)</option>
                    <option value="subtract">Remove quantity (-)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    required
                    value={adjustQty}
                    onChange={(e) => setAdjustQty(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Reserved
                  </label>
                  <input
                    type="number"
                    value={adjustReserved}
                    onChange={(e) => setAdjustReserved(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Reorder at
                  </label>
                  <input
                    type="number"
                    value={adjustReorderAt}
                    onChange={(e) => setAdjustReorderAt(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAdjustOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingAdjust}
                className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                {savingAdjust ? "Saving..." : "Save adjustment"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
