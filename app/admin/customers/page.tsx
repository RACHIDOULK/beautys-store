"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

interface OrderRecord {
  id: string;
  customer_name?: string | null;
  customer_email?: string | null;
  customer_phone?: string | null;
  city?: string | null;
  total_price?: number | null;
  created_at: string;
}

interface CustomerRow {
  id: string;
  name: string;
  emailOrPhone: string;
  phone: string;
  location: string;
  ordersCount: number;
  totalSpent: number;
  lastOrderDate: string;
  lastOrderTs: number;
  segment: "vip" | "active" | "at_risk";
}

type SegmentTab = "all" | "vip" | "active" | "at_risk";

function formatCustomerDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return (name.trim().slice(0, 2) || "CL").toUpperCase();
}

function deriveSegment(
  ordersCount: number,
  totalSpent: number,
  lastOrderTs: number
): "vip" | "active" | "at_risk" {
  const daysSinceLastOrder =
    lastOrderTs > 0
      ? (Date.now() - lastOrderTs) / (1000 * 60 * 60 * 24)
      : 999;

  if (totalSpent >= 1200 || ordersCount >= 5) return "vip";
  if (daysSinceLastOrder > 30) return "at_risk";
  return "active";
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [nowTs, setNowTs] = useState<number>(0);

  const [globalSearch, setGlobalSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<SegmentTab>("all");
  const [sortOrder, setSortOrder] = useState<
    "newest" | "spent_high" | "orders_high" | "name_asc"
  >("newest");

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newContact, setNewContact] = useState("");
  const [newCity, setNewCity] = useState("Salé, MA");
  const [newSegment, setNewSegment] = useState<"vip" | "active" | "at_risk">(
    "active"
  );

  const [inspectedCustomer, setInspectedCustomer] = useState<CustomerRow | null>(
    null
  );

  useEffect(() => {
    async function loadCustomersFromOrders() {
      setLoading(true);
      const { data } = await supabase
        .from("orders")
        .select(
          "id, customer_name, customer_email, customer_phone, city, total_price, created_at"
        )
        .order("created_at", { ascending: false });

      const orders = (data as OrderRecord[]) || [];
      const map = new Map<
        string,
        {
          id: string;
          name: string;
          emailOrPhone: string;
          phone: string;
          location: string;
          ordersCount: number;
          totalSpent: number;
          lastOrderTs: number;
          lastOrderRaw: string;
        }
      >();

      for (const ord of orders) {
        const cleanName = (ord.customer_name || "Client Beautys").trim();
        const cleanPhone = (ord.customer_phone || "").trim();
        const cleanEmail = (ord.customer_email || "").trim();
        const contact = cleanEmail || cleanPhone || "contact@beautys.ma";
        const key = (
          cleanPhone ||
          cleanEmail ||
          cleanName
        ).toLowerCase();

        const ts = new Date(ord.created_at).getTime() || 0;
        const price = Number(ord.total_price || 0);
        const cityLabel = ord.city
          ? ord.city.includes(",")
            ? ord.city
            : `${ord.city}, MA`
          : "Salé, MA";

        if (!map.has(key)) {
          map.set(key, {
            id: `cust-${key}`,
            name: cleanName,
            emailOrPhone: contact,
            phone: cleanPhone || "—",
            location: cityLabel,
            ordersCount: 1,
            totalSpent: price,
            lastOrderTs: ts,
            lastOrderRaw: ord.created_at,
          });
        } else {
          const existing = map.get(key)!;
          existing.ordersCount += 1;
          existing.totalSpent += price;
          if (ts > existing.lastOrderTs) {
            existing.lastOrderTs = ts;
            existing.lastOrderRaw = ord.created_at;
            existing.location = cityLabel;
          }
        }
      }

      const built: CustomerRow[] = Array.from(map.values()).map((item) => ({
        id: item.id,
        name: item.name,
        emailOrPhone: item.emailOrPhone,
        phone: item.phone,
        location: item.location,
        ordersCount: item.ordersCount,
        totalSpent: item.totalSpent,
        lastOrderDate: formatCustomerDate(item.lastOrderRaw),
        lastOrderTs: item.lastOrderTs,
        segment: deriveSegment(
          item.ordersCount,
          item.totalSpent,
          item.lastOrderTs
        ),
      }));

      setNowTs(Date.now());
      setCustomers(built);
      setLoading(false);
    }

    loadCustomersFromOrders();
  }, []);

  const stats = useMemo(() => {
    const total = customers.length;
    const vipCount = customers.filter((c) => c.segment === "vip").length;
    const activeCount = customers.filter((c) => c.segment === "active").length;
    const atRiskCount = customers.filter((c) => c.segment === "at_risk").length;

    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    const newCustomers = customers.filter(
      (c) => c.lastOrderTs > 0 && nowTs > 0 && nowTs - c.lastOrderTs <= thirtyDaysMs
    ).length;

    const returningCustomers = customers.filter((c) => c.ordersCount > 1).length;
    const returningRate =
      total > 0 ? ((returningCustomers / total) * 100).toFixed(1) : "0.0";

    const totalRevenue = customers.reduce((sum, c) => sum + c.totalSpent, 0);
    const avgLifetimeValue =
      total > 0 ? (totalRevenue / total).toFixed(2) : "0.00";

    return {
      total,
      vipCount,
      activeCount,
      atRiskCount,
      newCustomers,
      returningRate,
      avgLifetimeValue,
    };
  }, [customers, nowTs]);

  const filteredCustomers = useMemo(() => {
    const q = `${searchQuery} ${globalSearch}`.trim().toLowerCase();

    const list = customers.filter((c) => {
      if (activeTab !== "all" && c.segment !== activeTab) return false;
      if (q) {
        const match =
          c.name.toLowerCase().includes(q) ||
          c.emailOrPhone.toLowerCase().includes(q) ||
          c.location.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortOrder === "spent_high") {
      sorted.sort((a, b) => b.totalSpent - a.totalSpent);
    } else if (sortOrder === "orders_high") {
      sorted.sort((a, b) => b.ordersCount - a.ordersCount);
    } else if (sortOrder === "name_asc") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      sorted.sort((a, b) => b.lastOrderTs - a.lastOrderTs);
    }

    return sorted;
  }, [customers, searchQuery, globalSearch, activeTab, sortOrder]);

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const created: CustomerRow = {
      id: `cust-${now}`,
      name: newName.trim(),
      emailOrPhone: newContact.trim() || "client@beautys.ma",
      phone: newContact.trim() || "—",
      location: newCity.trim() || "Salé, MA",
      ordersCount: 1,
      totalSpent: 0,
      lastOrderDate: formatCustomerDate(nowIso),
      lastOrderTs: now,
      segment: newSegment,
    };

    setNowTs(now);
    setCustomers((prev) => [created, ...prev]);
    setNewName("");
    setNewContact("");
    setNewCity("Salé, MA");
    setNewSegment("active");
    setIsAddOpen(false);
  };

  const handleExportCsv = () => {
    const rows = filteredCustomers.map((c) => [
      c.name,
      c.emailOrPhone,
      c.location,
      c.ordersCount,
      `${c.totalSpent.toFixed(2)} DH`,
      c.lastOrderDate,
      c.segment,
    ]);
    const csv =
      "data:text/csv;charset=utf-8," +
      [
        "Customer,Contact,Location,Orders,Total spent,Last order,Segment",
        ...rows.map((r) =>
          r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute("download", "beautys-customers.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderSegmentBadge = (segment: "vip" | "active" | "at_risk") => {
    if (segment === "vip") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          VIP
        </span>
      );
    }
    if (segment === "at_risk") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/80">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          At risk
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Active
      </span>
    );
  };

  const tabs: { key: SegmentTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: stats.total },
    { key: "vip", label: "VIP", count: stats.vipCount },
    { key: "active", label: "Active", count: stats.activeCount },
    { key: "at_risk", label: "At risk", count: stats.atRiskCount },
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

        {/* محتوى صفحة Customers */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* العنوان وزر Export CSV و + Add customer */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Customers
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                See who&apos;s buying, and how much they&apos;re worth to your
                store.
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
                onClick={() => setIsAddOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>+</span>
                <span>Add customer</span>
              </button>
            </div>
          </div>

          {/* بطاقات الإحصائيات العلوية */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Total customers
                </span>
                <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                  👥
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : stats.total.toLocaleString()}
              </p>
              <p className="text-[11px] font-semibold text-emerald-600 mt-2">
                +{stats.newCustomers} this month
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  New customers
                </span>
                <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-bold">
                  👤+
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : stats.newCustomers}
              </p>
              <p className="text-[11px] font-semibold text-emerald-600 mt-2">
                ↗ Last 30 days
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Returning rate
                </span>
                <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                  ⇄
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : `${stats.returningRate}%`}
              </p>
              <p className="text-[11px] font-semibold text-emerald-600 mt-2">
                Repeat buyers
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Avg. lifetime value
                </span>
                <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                  💳
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {loading ? "..." : `${stats.avgLifetimeValue} DH`}
              </p>
              <p className="text-[11px] font-semibold text-emerald-600 mt-2">
                ↗ Beautys.ma LTV
              </p>
            </div>
          </section>

          {/* الحاوية الرئيسية للتبويبات والبحث والجدول */}
          <section className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 space-y-4">
            {/* تبويبات الشرائح */}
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

            {/* شريط البحث والترتيب */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 w-full sm:w-56">
                <span className="text-xs text-slate-400">🔍</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name or email..."
                  className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <select
                value={sortOrder}
                onChange={(e) =>
                  setSortOrder(
                    e.target.value as
                      | "newest"
                      | "spent_high"
                      | "orders_high"
                      | "name_asc"
                  )
                }
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="newest">Newest first</option>
                <option value="spent_high">Total spent: High to low</option>
                <option value="orders_high">Most orders</option>
                <option value="name_asc">Name: A to Z</option>
              </select>
            </div>

            {/* جدول الزبائن */}
            <div className="overflow-x-auto border border-slate-200/70 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-3">Location</th>
                    <th className="py-3 px-3">Orders</th>
                    <th className="py-3 px-3">Total spent</th>
                    <th className="py-3 px-3">Last order</th>
                    <th className="py-3 px-3">Segment</th>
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
                        Loading customers...
                      </td>
                    </tr>
                  ) : filteredCustomers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-slate-500"
                      >
                        No customers found.
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((cust) => (
                      <tr
                        key={cust.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                              {getInitials(cust.name)}
                            </div>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setInspectedCustomer(cust)}
                                className="font-semibold text-indigo-600 hover:underline cursor-pointer text-left truncate block max-w-[220px]"
                              >
                                {cust.name}
                              </button>
                              <p className="text-[11px] text-slate-400 truncate max-w-[220px] mt-0.5">
                                {cust.emailOrPhone}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 font-medium text-slate-800 whitespace-nowrap">
                          {cust.location}
                        </td>

                        <td className="py-3.5 px-3 font-medium text-slate-800 whitespace-nowrap">
                          {cust.ordersCount}
                        </td>

                        <td className="py-3.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                          {cust.totalSpent.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          DH
                        </td>

                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                          {cust.lastOrderDate}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {renderSegmentBadge(cust.segment)}
                        </td>

                        <td className="py-3.5 pl-2 pr-4 text-right">
                          <button
                            type="button"
                            onClick={() => setInspectedCustomer(cust)}
                            title="Inspect customer"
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

            <div className="pt-1 text-xs text-slate-400">
              Showing {filteredCustomers.length} of {customers.length}{" "}
              customers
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

      {/* نافذة إضافة زبون جديد (+ Add customer) */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddCustomer}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                Add customer
              </h2>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex: Salma Benali"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Email or phone
                </label>
                <input
                  type="text"
                  required
                  value={newContact}
                  onChange={(e) => setNewContact(e.target.value)}
                  placeholder="Ex: salma@email.com ou 06 12 34 56 78"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    placeholder="Rabat, MA"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Segment
                  </label>
                  <select
                    value={newSegment}
                    onChange={(e) =>
                      setNewSegment(
                        e.target.value as "vip" | "active" | "at_risk"
                      )
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="vip">VIP</option>
                    <option value="at_risk">At risk</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Save customer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* نافذة معاينة تفاصيل الزبون */}
      {inspectedCustomer && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs text-slate-400">Customer Profile</p>
                <h2 className="text-base font-bold text-slate-900">
                  {inspectedCustomer.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectedCustomer(null)}
                className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-400">Contact</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {inspectedCustomer.emailOrPhone}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Location</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {inspectedCustomer.location}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Orders</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {inspectedCustomer.ordersCount}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Total spent</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {inspectedCustomer.totalSpent.toFixed(2)} DH
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
