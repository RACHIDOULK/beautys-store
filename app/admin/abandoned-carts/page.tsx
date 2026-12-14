"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

type CartStatus = "not_recovered" | "email_sent" | "recovered";
type CartTab = "all" | CartStatus;

interface DbCart {
  id: string;
  customer_name?: string | null;
  customer_contact?: string | null;
  items_count?: number | null;
  cart_value?: number | null;
  abandoned_label?: string | null;
  status?: string | null;
  created_at?: string;
}

interface CartRow {
  id: string;
  customerName: string;
  customerContact: string;
  itemsCount: number;
  cartValue: number;
  abandonedLabel: string;
  status: CartStatus;
}

function normalizeStatus(status?: string | null): CartStatus {
  const value = (status || "").toLowerCase().trim();
  if (value === "email_sent" || value === "sent") return "email_sent";
  if (value === "recovered" || value === "completed") return "recovered";
  return "not_recovered";
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length >= 2
    ? (parts[0][0] + parts[1][0]).toUpperCase()
    : (name.trim().slice(0, 2) || "CL").toUpperCase();
}

const INITIAL_CARTS: CartRow[] = [
  { id: "cart-1", customerName: "Salma El Mansouri", customerContact: "salma.mansouri@beautys.ma", itemsCount: 3, cartValue: 485, abandonedLabel: "2 hours ago", status: "not_recovered" },
  { id: "cart-2", customerName: "Yasmine Tazi", customerContact: "06 61 42 18 90", itemsCount: 1, cartValue: 195, abandonedLabel: "5 hours ago", status: "email_sent" },
  { id: "cart-3", customerName: "Kenza Berrada", customerContact: "kenza.berrada@mail.com", itemsCount: 2, cartValue: 545, abandonedLabel: "Yesterday", status: "recovered" },
  { id: "cart-4", customerName: "Nadia Alaoui", customerContact: "nadia.alaoui@mail.com", itemsCount: 4, cartValue: 720, abandonedLabel: "Yesterday", status: "not_recovered" },
  { id: "cart-5", customerName: "Hajar Bennani", customerContact: "06 70 19 55 21", itemsCount: 1, cartValue: 165, abandonedLabel: "2 days ago", status: "email_sent" },
  { id: "cart-6", customerName: "Imane Idrissi", customerContact: "imane.idrissi@mail.com", itemsCount: 2, cartValue: 380, abandonedLabel: "2 days ago", status: "recovered" },
  { id: "cart-7", customerName: "Sofia Chraibi", customerContact: "sofia.chraibi@mail.com", itemsCount: 1, cartValue: 120, abandonedLabel: "3 days ago", status: "not_recovered" },
];

function StatusPill({ status }: { status: CartStatus }) {
  if (status === "recovered") return <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Recovered</span>;
  if (status === "email_sent") return <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700"><span className="h-1.5 w-1.5 rounded-full bg-amber-500" />Email sent</span>;
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700"><span className="h-1.5 w-1.5 rounded-full bg-rose-500" />Not recovered</span>;
}

export default function AdminAbandonedCartsPage() {
  const [carts, setCarts] = useState<CartRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalSearch, setGlobalSearch] = useState("");
  const [cartSearch, setCartSearch] = useState("");
  const [activeTab, setActiveTab] = useState<CartTab>("all");
  const [sendingId, setSendingId] = useState<string | null>(null);

  useEffect(() => {
    async function loadCarts() {
      setLoading(true);
      const { data, error } = await supabase
        .from("abandoned_carts")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        setCarts((data as DbCart[]).map((row, index) => ({
          id: row.id || `cart-${index}`,
          customerName: (row.customer_name || "Client Beautys").trim(),
          customerContact: (row.customer_contact || "client@beautys.ma").trim(),
          itemsCount: Math.max(1, Number(row.items_count ?? 1)),
          cartValue: Number(row.cart_value ?? 0),
          abandonedLabel: (row.abandoned_label || "2 hours ago").trim(),
          status: normalizeStatus(row.status),
        })));
      } else {
        setCarts(INITIAL_CARTS);
      }
      setLoading(false);
    }
    void loadCarts();
  }, []);

  const stats = useMemo(() => {
    let notRecovered = 0;
    let emailSent = 0;
    let recovered = 0;
    let potentialRevenue = 0;
    for (const cart of carts) {
      if (cart.status === "not_recovered") {
        notRecovered += 1;
        potentialRevenue += cart.cartValue;
      } else if (cart.status === "email_sent") {
        emailSent += 1;
        potentialRevenue += cart.cartValue;
      } else {
        recovered += 1;
      }
    }
    return {
      all: carts.length,
      notRecovered,
      emailSent,
      recovered,
      potentialRevenue,
      recoveryRate: carts.length > 0 ? ((recovered / carts.length) * 100).toFixed(1) : "0.0",
    };
  }, [carts]);

  const filteredCarts = useMemo(() => {
    const query = `${cartSearch} ${globalSearch}`.trim().toLowerCase();
    return carts.filter((cart) => {
      if (activeTab !== "all" && cart.status !== activeTab) return false;
      return !query || cart.customerName.toLowerCase().includes(query) || cart.customerContact.toLowerCase().includes(query);
    });
  }, [activeTab, cartSearch, carts, globalSearch]);

  async function handleSendReminder(id: string) {
    setSendingId(id);
    setCarts((previous) => previous.map((cart) => cart.id === id ? { ...cart, status: "email_sent" } : cart));
    if (/^[0-9a-f-]{36}$/i.test(id)) {
      await supabase.from("abandoned_carts").update({ status: "email_sent" }).eq("id", id);
    }
    setTimeout(() => setSendingId(null), 600);
  }

  function handleExportCsv() {
    const csv = [
      "Customer,Contact,Items,Cart value,Abandoned,Status",
      ...filteredCarts.map((cart) =>
        [cart.customerName, cart.customerContact, `${cart.itemsCount} ${cart.itemsCount === 1 ? "item" : "items"}`, `${cart.cartValue.toFixed(2)} DH`, cart.abandonedLabel, cart.status]
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(","),
      ),
    ].join("\n");
    const link = document.createElement("a");
    link.href = `data:text/csv;charset=utf-8,${encodeURI(csv)}`;
    link.download = "beautys-abandoned-carts.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  const tabs: { key: CartTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: stats.all },
    { key: "not_recovered", label: "Not recovered", count: stats.notRecovered },
    { key: "email_sent", label: "Email sent", count: stats.emailSent },
    { key: "recovered", label: "Recovered", count: stats.recovered },
  ];

  return (
    <div className="flex min-h-screen w-full bg-[#F7F8FA] text-slate-900">
      <div className="hidden lg:block"><AdminSidebar /></div>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200/80 bg-white px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex w-full max-w-xs items-center gap-2 rounded-lg border border-slate-200/60 bg-slate-100/90 px-3 py-1.5">
            <span className="text-xs text-slate-400">🔍</span>
            <input value={globalSearch} onChange={(event) => setGlobalSearch(event.target.value)} placeholder="Search anything..." className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none" />
            <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-400">/</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Link href="/" className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"><span>🛍️</span><span>Beautys Store</span></Link>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">R</div>
          </div>
        </header>

        <main className="flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div><h1 className="text-2xl font-bold tracking-tight text-slate-900">Abandoned Carts</h1><p className="mt-0.5 text-xs text-slate-500 sm:text-sm">Win back sales from carts that were never checked out.</p></div>
            <button type="button" onClick={handleExportCsv} className="inline-flex cursor-pointer items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:self-auto"><span>↓</span><span>Export CSV</span></button>
          </div>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon="🛒" title="Abandoned carts" value={loading ? "..." : String(stats.all)} subtitle="Last 7 days" />
            <StatCard icon="↻" title="Recovery rate" value={loading ? "..." : `${stats.recoveryRate}%`} subtitle="+3.1%" green />
            <StatCard icon="💳" title="Potential revenue" value={loading ? "..." : `${stats.potentialRevenue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DH`} subtitle="If all recovered" pink />
            <StatCard icon="✉" title="Recovery emails sent" value={loading ? "..." : String(stats.emailSent)} subtitle="This week" />
          </section>

          <section className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              {tabs.map((tab) => (
                <button key={tab.key} type="button" onClick={() => setActiveTab(tab.key)} className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${activeTab === tab.key ? "bg-[#111827] text-white" : "bg-transparent text-slate-600 hover:bg-slate-100"}`}>
                  <span>{tab.label}</span><span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${activeTab === tab.key ? "bg-white/15 text-white" : "bg-slate-100 text-slate-600"}`}>{tab.count}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 sm:w-56"><span className="text-xs text-slate-400">🔍</span><input value={cartSearch} onChange={(event) => setCartSearch(event.target.value)} placeholder="Search by customer..." className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none" /></div>
            <div className="overflow-x-auto rounded-lg border border-slate-200/70">
              <table className="w-full border-collapse text-left">
                <thead><tr className="border-b border-slate-200/70 bg-slate-50/90 text-[11px] font-semibold text-slate-500"><th className="px-4 py-3">Customer</th><th className="px-3 py-3">Items</th><th className="px-3 py-3">Cart value</th><th className="px-3 py-3">Abandoned</th><th className="px-3 py-3">Status</th><th className="py-3 pl-2 pr-4 text-right"></th></tr></thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {loading ? <tr><td colSpan={6} className="py-10 text-center text-slate-500">Loading abandoned carts...</td></tr> :
                   filteredCarts.length === 0 ? <tr><td colSpan={6} className="py-10 text-center text-slate-500">No abandoned carts found.</td></tr> :
                   filteredCarts.map((cart) => (
                    <tr key={cart.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-4 py-3.5"><div className="flex items-center gap-3"><div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-[11px] font-bold text-slate-700">{initials(cart.customerName)}</div><div className="min-w-0"><p className="max-w-[200px] truncate font-semibold text-slate-900">{cart.customerName}</p><p className="max-w-[200px] truncate text-[11px] text-slate-400">{cart.customerContact}</p></div></div></td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-slate-600">{cart.itemsCount} {cart.itemsCount === 1 ? "item" : "items"}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 font-bold text-slate-900">{cart.cartValue.toFixed(2)} DH</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-slate-600">{cart.abandonedLabel}</td>
                      <td className="whitespace-nowrap px-3 py-3.5"><StatusPill status={cart.status} /></td>
                      <td className="whitespace-nowrap py-3.5 pl-2 pr-4 text-right">
                        {cart.status === "recovered" ? <span className="text-[11px] text-slate-400">Order placed</span> :
                          <button type="button" onClick={() => void handleSendReminder(cart.id)} disabled={sendingId === cart.id} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-wait"><span>✉</span><span>{sendingId === cart.id ? "Sent" : "Send reminder"}</span></button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pt-1 text-xs text-slate-400">Showing {filteredCarts.length} of {carts.length} carts</div>
          </section>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 bg-white/60 px-4 py-4 text-[11px] text-slate-400 sm:px-6 lg:px-8">
          <span>© 2026 Beautys.ma. All rights reserved.</span>
          <div className="flex items-center gap-4"><Link href="/" className="hover:text-slate-600">Storefront</Link><Link href="/admin/orders" className="hover:text-slate-600">Orders</Link></div>
        </footer>
      </div>
    </div>
  );
}

function StatCard({ icon, title, value, subtitle, green, pink }: { icon: string; title: string; value: string; subtitle: string; green?: boolean; pink?: boolean }) {
  return <div className="flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-white p-5"><div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm ${green ? "bg-emerald-50 text-emerald-600" : pink ? "bg-pink-50 text-[#9D2E6B]" : "bg-slate-100 text-slate-600"}`}>{icon}</div><div><p className="text-xs font-medium text-slate-500">{title}</p><p className="mt-1 text-2xl font-bold text-slate-900">{value}</p><p className={`mt-1 text-[11px] font-semibold ${green ? "text-emerald-600" : "text-slate-400"}`}>{subtitle}</p></div></div>;
}
