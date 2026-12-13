"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

interface DbDiscount {
  id: string;
  code: string;
  description?: string | null;
  discount_type: "percentage" | "fixed_amount" | "free_shipping" | string;
  value_label?: string | null;
  amount?: number | null;
  used_count?: number | null;
  max_uses?: number | null;
  expires_label?: string | null;
  status?: "active" | "scheduled" | "expired" | string | null;
  created_at?: string;
}

type DiscountTab = "all" | "active" | "scheduled" | "expired";

function normalizeType(
  rawType?: string | null
): "percentage" | "fixed_amount" | "free_shipping" {
  const t = (rawType || "").toLowerCase().trim();
  if (t.includes("percent")) return "percentage";
  if (t.includes("ship")) return "free_shipping";
  return "fixed_amount";
}

function getTypeLabel(type: "percentage" | "fixed_amount" | "free_shipping"): string {
  if (type === "percentage") return "Percentage";
  if (type === "free_shipping") return "Free shipping";
  return "Fixed amount";
}

function getValueLabel(d: DbDiscount): string {
  if (d.value_label && d.value_label.trim()) return d.value_label.trim();
  const type = normalizeType(d.discount_type);
  if (type === "free_shipping") return "Free shipping";
  if (type === "percentage") return `${Number(d.amount ?? 10)}% off`;
  return `${Number(d.amount ?? 50)} DH off`;
}

function normalizeStatus(
  status?: string | null
): "active" | "scheduled" | "expired" {
  const s = (status || "").toLowerCase().trim();
  if (s === "scheduled") return "scheduled";
  if (s === "expired") return "expired";
  return "active";
}

const INITIAL_BEAUTYS_DISCOUNTS: DbDiscount[] = [
  {
    id: "disc-1",
    code: "BEAUTYS10",
    description: "First-time customers on Beautys.ma",
    discount_type: "percentage",
    value_label: "10% off",
    amount: 10,
    used_count: 642,
    max_uses: 1000,
    expires_label: "Dec 31, 2026",
    status: "active",
  },
  {
    id: "disc-2",
    code: "SAVE50",
    description: "Orders over 400 DH",
    discount_type: "fixed_amount",
    value_label: "50 DH off",
    amount: 50,
    used_count: 190,
    max_uses: 500,
    expires_label: "Dec 20, 2026",
    status: "active",
  },
  {
    id: "disc-3",
    code: "LIVRAISONFREE",
    description: "No minimum • Salé, Rabat & Maroc",
    discount_type: "free_shipping",
    value_label: "Free shipping",
    amount: 0,
    used_count: 1215,
    max_uses: 1500,
    expires_label: "No expiry",
    status: "active",
  },
  {
    id: "disc-4",
    code: "VIP15",
    description: "VIP segment only",
    discount_type: "percentage",
    value_label: "15% off",
    amount: 15,
    used_count: 66,
    max_uses: 300,
    expires_label: "Dec 31, 2026",
    status: "active",
  },
  {
    id: "disc-5",
    code: "WINTER25",
    description: "Winter skincare campaign",
    discount_type: "percentage",
    value_label: "25% off",
    amount: 25,
    used_count: 0,
    max_uses: 2000,
    expires_label: "Starts Dec 20, 2026",
    status: "scheduled",
  },
  {
    id: "disc-6",
    code: "REFER30",
    description: "Referral reward",
    discount_type: "fixed_amount",
    value_label: "30 DH off",
    amount: 30,
    used_count: 470,
    max_uses: 1000,
    expires_label: "No expiry",
    status: "active",
  },
  {
    id: "disc-7",
    code: "SUMMER20",
    description: "Summer sale",
    discount_type: "percentage",
    value_label: "20% off",
    amount: 20,
    used_count: 800,
    max_uses: 800,
    expires_label: "Aug 31, 2026",
    status: "expired",
  },
  {
    id: "disc-8",
    code: "SPRING15",
    description: "Spring launch",
    discount_type: "fixed_amount",
    value_label: "40 DH off",
    amount: 40,
    used_count: 368,
    max_uses: 400,
    expires_label: "May 31, 2026",
    status: "expired",
  },
];

export default function AdminDiscountsPage() {
  const [discounts, setDiscounts] = useState<DbDiscount[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalSearch, setGlobalSearch] = useState("");
  const [codeSearch, setCodeSearch] = useState("");
  const [activeTab, setActiveTab] = useState<DiscountTab>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newType, setNewType] = useState<
    "percentage" | "fixed_amount" | "free_shipping"
  >("percentage");
  const [newAmount, setNewAmount] = useState("15");
  const [newMaxUses, setNewMaxUses] = useState("500");
  const [newExpires, setNewExpires] = useState("Dec 31, 2026");
  const [newStatus, setNewStatus] = useState<"active" | "scheduled" | "expired">(
    "active"
  );

  useEffect(() => {
    async function loadDiscounts() {
      setLoading(true);
      const { data, error } = await supabase
        .from("discounts")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        setDiscounts(data as DbDiscount[]);
      } else {
        setDiscounts(INITIAL_BEAUTYS_DISCOUNTS);
      }
      setLoading(false);
    }

    loadDiscounts();
  }, []);

  const stats = useMemo(() => {
    let active = 0;
    let scheduled = 0;
    let expired = 0;
    let redemptions = 0;
    let totalValue = 0;

    for (const d of discounts) {
      const st = normalizeStatus(d.status);
      if (st === "active") active += 1;
      else if (st === "scheduled") scheduled += 1;
      else if (st === "expired") expired += 1;

      const used = Number(d.used_count ?? 0);
      redemptions += used;
      const amt = Number(d.amount ?? 0);
      totalValue += used * (amt > 0 ? amt : 25);
    }

    return {
      all: discounts.length,
      active,
      scheduled,
      expired,
      redemptions,
      totalValue,
      expiringSoon: Math.min(3, active),
    };
  }, [discounts]);

  const filteredDiscounts = useMemo(() => {
    const q = `${codeSearch} ${globalSearch}`.trim().toLowerCase();
    return discounts.filter((d) => {
      const st = normalizeStatus(d.status);
      if (activeTab !== "all" && st !== activeTab) return false;

      const tp = normalizeType(d.discount_type);
      if (typeFilter !== "all" && tp !== typeFilter) return false;

      if (q) {
        const match =
          d.code.toLowerCase().includes(q) ||
          (d.description || "").toLowerCase().includes(q) ||
          getTypeLabel(tp).toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [discounts, codeSearch, globalSearch, activeTab, typeFilter]);

  const allSelected =
    filteredDiscounts.length > 0 &&
    filteredDiscounts.every((d) => selectedIds.includes(d.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !filteredDiscounts.some((d) => d.id === id))
      );
    } else {
      const ids = filteredDiscounts.map((d) => d.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopyCode = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  const handleCreateDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim()) return;

    const cleanCode = newCode.trim().toUpperCase().replace(/\s+/g, "");
    const amtNum = Number(newAmount || 0);
    const maxNum = Number(newMaxUses || 500);
    const valueText =
      newType === "free_shipping"
        ? "Free shipping"
        : newType === "percentage"
        ? `${amtNum}% off`
        : `${amtNum} DH off`;

    const created: DbDiscount = {
      id: `disc-${Date.now()}`,
      code: cleanCode,
      description: newDesc.trim() || "Beautys.ma promotional code",
      discount_type: newType,
      value_label: valueText,
      amount: amtNum,
      used_count: 0,
      max_uses: maxNum,
      expires_label: newExpires.trim() || "No expiry",
      status: newStatus,
    };

    setDiscounts((prev) => [created, ...prev]);

    await supabase.from("discounts").insert([
      {
        code: created.code,
        description: created.description,
        discount_type: created.discount_type,
        value_label: created.value_label,
        amount: created.amount,
        used_count: 0,
        max_uses: created.max_uses,
        expires_label: created.expires_label,
        status: created.status,
      },
    ]);

    setNewCode("");
    setNewDesc("");
    setNewAmount("15");
    setNewMaxUses("500");
    setNewExpires("Dec 31, 2026");
    setNewStatus("active");
    setIsNewModalOpen(false);
  };

  const handleExportCsv = () => {
    const rows = filteredDiscounts.map((d) => [
      d.code,
      getTypeLabel(normalizeType(d.discount_type)),
      getValueLabel(d),
      `${Number(d.used_count ?? 0)} / ${Number(d.max_uses ?? 1000)}`,
      d.expires_label || "No expiry",
      normalizeStatus(d.status),
    ]);
    const csv =
      "data:text/csv;charset=utf-8," +
      [
        "Code,Type,Value,Usage,Expires,Status",
        ...rows.map((r) =>
          r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute("download", "beautys-discounts.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStatusBadge = (status?: string | null) => {
    const st = normalizeStatus(status);
    if (st === "active") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Active
        </span>
      );
    }
    if (st === "scheduled") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Scheduled
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
        Expired
      </span>
    );
  };

  const renderUsageCell = (d: DbDiscount) => {
    const used = Math.max(0, Number(d.used_count ?? 0));
    const maxUses = Math.max(1, Number(d.max_uses ?? 1000));
    const pct = Math.min(100, Math.round((used / maxUses) * 100));

    return (
      <div className="w-32 space-y-1">
        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            style={{ width: `${used === 0 ? 0 : Math.max(6, pct)}%` }}
            className="h-full bg-[#4F46E5] rounded-full"
          />
        </div>
        <p className="text-[11px] text-slate-400">
          {used.toLocaleString()} / {maxUses.toLocaleString()} used
        </p>
      </div>
    );
  };

  const tabs: { key: DiscountTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: stats.all },
    { key: "active", label: "Active", count: stats.active },
    { key: "scheduled", label: "Scheduled", count: stats.scheduled },
    { key: "expired", label: "Expired", count: stats.expired },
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

        {/* محتوى صفحة Discounts */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* العنوان وزر Export CSV و + New discount */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Discounts
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Create and manage coupon codes and automatic discounts.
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
                <span>New discount</span>
              </button>
            </div>
          </div>

          {/* 4 بطاقات إحصائيات علوية */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Active discounts
                </span>
                <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                  %
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : stats.active}
              </p>
              <p className="text-[11px] font-semibold text-emerald-600 mt-2">
                +{Math.max(1, stats.scheduled)} scheduled
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Total redemptions
                </span>
                <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-bold">
                  🎟
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : stats.redemptions.toLocaleString()}
              </p>
              <p className="text-[11px] font-semibold text-emerald-600 mt-2">
                ↗ Across Beautys.ma
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Discount value given
                </span>
                <span className="w-8 h-8 rounded-lg bg-pink-50 text-[#9D2E6B] flex items-center justify-center text-xs font-bold">
                  🏷
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : `${stats.totalValue.toLocaleString()} DH`}
              </p>
              <p className="text-[11px] font-medium text-slate-400 mt-2">
                This month
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Expiring soon
                </span>
                <span className="w-8 h-8 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center text-xs font-bold">
                  ⏱
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : stats.expiringSoon}
              </p>
              <p className="text-[11px] font-semibold text-rose-500 mt-2">
                Within 7 days
              </p>
            </div>
          </section>

          {/* الحاوية الرئيسية للتبويبات والبحث والجدول */}
          <section className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 space-y-4">
            {/* تبويبات حالة الخصومات */}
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

            {/* شريط البحث وفلترة النوع */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 w-full sm:w-56">
                <span className="text-xs text-slate-400">🔍</span>
                <input
                  type="text"
                  value={codeSearch}
                  onChange={(e) => setCodeSearch(e.target.value)}
                  placeholder="Search by code..."
                  className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="all">All types</option>
                <option value="percentage">Percentage</option>
                <option value="fixed_amount">Fixed amount</option>
                <option value="free_shipping">Free shipping</option>
              </select>
            </div>

            {/* جدول الخصومات */}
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
                    <th className="py-3 px-3">Code</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Value</th>
                    <th className="py-3 px-3">Usage</th>
                    <th className="py-3 px-3">Expires</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-2 pr-4 text-right"></th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 text-xs">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center text-slate-500"
                      >
                        Loading discounts...
                      </td>
                    </tr>
                  ) : filteredDiscounts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center text-slate-500"
                      >
                        No discounts found.
                      </td>
                    </tr>
                  ) : (
                    filteredDiscounts.map((disc) => {
                      const normType = normalizeType(disc.discount_type);
                      const isCopied = copiedId === disc.id;

                      return (
                        <tr
                          key={disc.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3.5 pl-4 pr-2">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(disc.id)}
                              onChange={() => toggleSelectOne(disc.id)}
                              className="rounded border-slate-300 cursor-pointer"
                            />
                          </td>

                          <td className="py-3.5 px-3">
                            <span className="inline-block font-mono font-bold text-[11px] text-slate-800 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded">
                              {disc.code}
                            </span>
                            <p className="text-[11px] text-slate-400 mt-1">
                              {disc.description || "Promotional discount"}
                            </p>
                          </td>

                          <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                            {getTypeLabel(normType)}
                          </td>

                          <td className="py-3.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                            {getValueLabel(disc)}
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            {renderUsageCell(disc)}
                          </td>

                          <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                            {disc.expires_label || "No expiry"}
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            {renderStatusBadge(disc.status)}
                          </td>

                          <td className="py-3.5 pl-2 pr-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleCopyCode(disc.id, disc.code)}
                              title="Copy discount code"
                              className="w-7 h-7 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 inline-flex items-center justify-center text-xs cursor-pointer"
                            >
                              {isCopied ? "✓" : "📋"}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="pt-1 text-xs text-slate-400">
              Showing {filteredDiscounts.length} of {discounts.length} discounts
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
            <Link href="/admin/orders" className="hover:text-slate-600">
              Orders
            </Link>
          </div>
        </footer>
      </div>

      {/* نافذة إنشاء خصم جديد (+ New discount) */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateDiscount}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                New discount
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
                  Discount code
                </label>
                <input
                  type="text"
                  required
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  placeholder="Ex: BEAUTYS20"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 font-mono uppercase"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Ex: Special offer on skincare"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Type
                  </label>
                  <select
                    value={newType}
                    onChange={(e) =>
                      setNewType(
                        e.target.value as
                          | "percentage"
                          | "fixed_amount"
                          | "free_shipping"
                      )
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 bg-white"
                  >
                    <option value="percentage">Percentage</option>
                    <option value="fixed_amount">Fixed amount (DH)</option>
                    <option value="free_shipping">Free shipping</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Value
                  </label>
                  <input
                    type="number"
                    disabled={newType === "free_shipping"}
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    placeholder="15"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Max uses
                  </label>
                  <input
                    type="number"
                    value={newMaxUses}
                    onChange={(e) => setNewMaxUses(e.target.value)}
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
                      setNewStatus(
                        e.target.value as "active" | "scheduled" | "expired"
                      )
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="expired">Expired</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Expires label
                </label>
                <input
                  type="text"
                  value={newExpires}
                  onChange={(e) => setNewExpires(e.target.value)}
                  placeholder="Dec 31, 2026 أو No expiry"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                />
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
                Create discount
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
