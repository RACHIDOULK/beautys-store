"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

interface DbCoupon {
  id: string;
  code?: string | null;
  issued_to?: string | null;
  value_label?: string | null;
  reason?: string | null;
  expires_label?: string | null;
  status?: string | null;
  created_at?: string;
}

interface CouponRow {
  id: string;
  code: string;
  issuedTo: string;
  valueLabel: string;
  reason: string;
  expiresLabel: string;
  status: "active" | "redeemed" | "expired";
}

type CouponTab = "all" | "active" | "redeemed" | "expired";

function normalizeCouponStatus(
  status?: string | null
): "active" | "redeemed" | "expired" {
  const s = (status || "").toLowerCase().trim();
  if (s === "redeemed" || s === "used") return "redeemed";
  if (s === "expired") return "expired";
  return "active";
}

function generateCouponCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let part = "";
  for (let i = 0; i < 6; i += 1) {
    part += chars[Math.floor(Math.random() * chars.length)];
  }
  return `CP-${part}`;
}

const INITIAL_BEAUTYS_COUPONS: CouponRow[] = [
  {
    id: "cp-1",
    code: "CP-9F21XZ",
    issuedTo: "Salma El Mansouri",
    valueLabel: "150.00 DH",
    reason: "Loyalty reward",
    expiresLabel: "Dec 31, 2026",
    status: "active",
  },
  {
    id: "cp-2",
    code: "CP-4A88TL",
    issuedTo: "Yasmine Tazi",
    valueLabel: "100.00 DH",
    reason: "Apology — late delivery",
    expiresLabel: "Never",
    status: "redeemed",
  },
  {
    id: "cp-3",
    code: "CP-7K02QM",
    issuedTo: "Kenza Berrada",
    valueLabel: "20%",
    reason: "Birthday gift",
    expiresLabel: "Dec 28, 2026",
    status: "active",
  },
  {
    id: "cp-4",
    code: "CP-1D55RP",
    issuedTo: "Nadia Alaoui",
    valueLabel: "250.00 DH",
    reason: "Support case #4421",
    expiresLabel: "Dec 25, 2026",
    status: "active",
  },
  {
    id: "cp-5",
    code: "CP-6W39VN",
    issuedTo: "Hajar Bennani",
    valueLabel: "100.00 DH",
    reason: "Referral bonus",
    expiresLabel: "Aug 20, 2026",
    status: "expired",
  },
  {
    id: "cp-6",
    code: "CP-3B71YH",
    issuedTo: "Imane Idrissi",
    valueLabel: "15%",
    reason: "Loyalty reward",
    expiresLabel: "Never",
    status: "redeemed",
  },
];

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalSearch, setGlobalSearch] = useState("");
  const [couponSearch, setCouponSearch] = useState("");
  const [activeTab, setActiveTab] = useState<CouponTab>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [issueCode, setIssueCode] = useState("");
  const [issueTo, setIssueTo] = useState("");
  const [issueValue, setIssueValue] = useState("100.00 DH");
  const [issueReason, setIssueReason] = useState("Loyalty reward");
  const [issueExpires, setIssueExpires] = useState("Never");

  useEffect(() => {
    async function loadCoupons() {
      setLoading(true);
      const { data, error } = await supabase
        .from("coupons")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        const mapped = (data as DbCoupon[]).map((row, idx) => ({
          id: row.id || `cp-${idx}`,
          code: (row.code || generateCouponCode()).trim().toUpperCase(),
          issuedTo: (row.issued_to || "Client Beautys").trim(),
          valueLabel: (row.value_label || "100.00 DH").trim(),
          reason: (row.reason || "Loyalty reward").trim(),
          expiresLabel: (row.expires_label || "Never").trim(),
          status: normalizeCouponStatus(row.status),
        }));
        setCoupons(mapped);
      } else {
        setCoupons(INITIAL_BEAUTYS_COUPONS);
      }
      setLoading(false);
    }

    loadCoupons();
  }, []);

  const stats = useMemo(() => {
    let active = 0;
    let redeemed = 0;
    let expired = 0;

    for (const c of coupons) {
      if (c.status === "active") active += 1;
      else if (c.status === "redeemed") redeemed += 1;
      else if (c.status === "expired") expired += 1;
    }

    const total = coupons.length;
    const redemptionRate =
      total > 0 ? Math.round((redeemed / total) * 100) : 0;

    return {
      all: total,
      active,
      redeemed,
      expired,
      redemptionRate,
    };
  }, [coupons]);

  const filteredCoupons = useMemo(() => {
    const q = `${couponSearch} ${globalSearch}`.trim().toLowerCase();
    return coupons.filter((c) => {
      if (activeTab !== "all" && c.status !== activeTab) return false;
      if (q) {
        const match =
          c.code.toLowerCase().includes(q) ||
          c.issuedTo.toLowerCase().includes(q) ||
          c.reason.toLowerCase().includes(q) ||
          c.valueLabel.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [coupons, couponSearch, globalSearch, activeTab]);

  const handleCopyCode = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  const handleIssueCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueCode.trim() || !issueTo.trim()) return;

    const cleanCode = issueCode.trim().toUpperCase();
    const created: CouponRow = {
      id: `cp-${Date.now()}`,
      code: cleanCode,
      issuedTo: issueTo.trim(),
      valueLabel: issueValue.trim() || "100.00 DH",
      reason: issueReason.trim() || "Loyalty reward",
      expiresLabel: issueExpires.trim() || "Never",
      status: "active",
    };

    setCoupons((prev) => [created, ...prev]);

    await supabase.from("coupons").insert([
      {
        code: created.code,
        issued_to: created.issuedTo,
        value_label: created.valueLabel,
        reason: created.reason,
        expires_label: created.expiresLabel,
        status: created.status,
      },
    ]);

    setIssueCode(generateCouponCode());
    setIssueTo("");
    setIssueValue("100.00 DH");
    setIssueReason("Loyalty reward");
    setIssueExpires("Never");
    setIsIssueModalOpen(false);
  };

  const handleExportCsv = () => {
    const rows = filteredCoupons.map((c) => [
      c.code,
      c.issuedTo,
      c.valueLabel,
      c.reason,
      c.expiresLabel,
      c.status,
    ]);
    const csv =
      "data:text/csv;charset=utf-8," +
      [
        "Code,Issued to,Value,Reason,Expires,Status",
        ...rows.map((r) =>
          r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute("download", "beautys-coupons.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStatusPill = (status: CouponRow["status"]) => {
    if (status === "active") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Active
        </span>
      );
    }
    if (status === "expired") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          Expired
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
        Redeemed
      </span>
    );
  };

  const tabs: { key: CouponTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: stats.all },
    { key: "active", label: "Active", count: stats.active },
    { key: "redeemed", label: "Redeemed", count: stats.redeemed },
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

        {/* محتوى صفحة Coupons */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* العنوان وزر Export CSV و + Issue coupon */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Coupons
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                One-off coupon codes issued to individual customers.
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
                onClick={() => {
                  setIssueCode(generateCouponCode());
                  setIsIssueModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>+</span>
                <span>Issue coupon</span>
              </button>
            </div>
          </div>

          {/* 4 بطاقات إحصائيات علوية كما في الصورة */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-sm shrink-0">
                🎟
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Total issued
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : stats.all}
                </p>
                <p className="text-[11px] font-medium text-slate-400 mt-1">
                  This month
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm shrink-0">
                ✓
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Active</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : stats.active}
                </p>
                <p className="text-[11px] font-medium text-slate-400 mt-1">
                  Not yet used
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center text-sm shrink-0">
                ☑
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Redeemed</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : stats.redeemed}
                </p>
                <p className="text-[11px] font-semibold text-emerald-600 mt-1">
                  {stats.redemptionRate}% redemption rate
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center text-sm shrink-0">
                ⊗
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Expired</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : stats.expired}
                </p>
                <p className="text-[11px] font-semibold text-rose-500 mt-1">
                  Unclaimed
                </p>
              </div>
            </div>
          </section>

          {/* الحاوية الرئيسية للتبويبات والبحث والجدول */}
          <section className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 space-y-4">
            {/* تبويبات الحالة */}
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

            {/* شريط البحث */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 w-full sm:w-56">
                <span className="text-xs text-slate-400">🔍</span>
                <input
                  type="text"
                  value={couponSearch}
                  onChange={(e) => setCouponSearch(e.target.value)}
                  placeholder="Search by code or custome..."
                  className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>

            {/* جدول الكوبونات */}
            <div className="overflow-x-auto border border-slate-200/70 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-3">Issued to</th>
                    <th className="py-3 px-3">Value</th>
                    <th className="py-3 px-3">Reason</th>
                    <th className="py-3 px-3">Expires</th>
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
                        Loading coupons...
                      </td>
                    </tr>
                  ) : filteredCoupons.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-slate-500"
                      >
                        No coupons found.
                      </td>
                    </tr>
                  ) : (
                    filteredCoupons.map((cp) => {
                      const isCopied = copiedId === cp.id;
                      return (
                        <tr
                          key={cp.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="inline-block font-mono font-bold text-[11px] text-slate-800 bg-slate-100 border border-slate-200/80 px-2.5 py-0.5 rounded">
                              {cp.code}
                            </span>
                          </td>

                          <td className="py-3.5 px-3 text-slate-800 font-medium whitespace-nowrap">
                            {cp.issuedTo}
                          </td>

                          <td className="py-3.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                            {cp.valueLabel}
                          </td>

                          <td className="py-3.5 px-3 text-slate-500 whitespace-nowrap">
                            {cp.reason}
                          </td>

                          <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                            {cp.expiresLabel}
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            {renderStatusPill(cp.status)}
                          </td>

                          <td className="py-3.5 pl-2 pr-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleCopyCode(cp.id, cp.code)}
                              title="Copy coupon code"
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
              Showing {filteredCoupons.length} of {coupons.length} coupons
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

      {/* نافذة إصدار كوبون (+ Issue coupon) */}
      {isIssueModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleIssueCoupon}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                Issue coupon
              </h2>
              <button
                type="button"
                onClick={() => setIsIssueModalOpen(false)}
                className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Coupon code
                </label>
                <input
                  type="text"
                  required
                  value={issueCode}
                  onChange={(e) => setIssueCode(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 font-mono uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Issued to
                  </label>
                  <input
                    type="text"
                    required
                    value={issueTo}
                    onChange={(e) => setIssueTo(e.target.value)}
                    placeholder="Customer name"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Value
                  </label>
                  <input
                    type="text"
                    required
                    value={issueValue}
                    onChange={(e) => setIssueValue(e.target.value)}
                    placeholder="100.00 DH أو 15%"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Reason
                  </label>
                  <input
                    type="text"
                    value={issueReason}
                    onChange={(e) => setIssueReason(e.target.value)}
                    placeholder="Loyalty reward"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Expires
                  </label>
                  <input
                    type="text"
                    value={issueExpires}
                    onChange={(e) => setIssueExpires(e.target.value)}
                    placeholder="Never أو Dec 31, 2026"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsIssueModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Issue coupon
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
