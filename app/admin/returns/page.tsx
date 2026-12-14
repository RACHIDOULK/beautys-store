"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

type ReturnStatus = "requested" | "approved" | "refunded" | "rejected";
type ReturnTab = "all" | ReturnStatus;

interface DbReturnRecord {
  id: string;
  rma_code?: string | null;
  order_code?: string | null;
  customer_name?: string | null;
  product_title?: string | null;
  reason?: string | null;
  amount?: number | null;
  status?: string | null;
  created_at?: string;
}

interface ReturnRow {
  id: string;
  rmaCode: string;
  orderCode: string;
  customerName: string;
  productTitle: string;
  reason: string;
  amount: number;
  status: ReturnStatus;
}

function normalizeStatus(status?: string | null): ReturnStatus {
  const value = (status || "").toLowerCase().trim();
  if (value === "approved") return "approved";
  if (value === "refunded") return "refunded";
  if (value === "rejected") return "rejected";
  return "requested";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (name.trim().slice(0, 2) || "CL").toUpperCase();
}

const INITIAL_RETURNS: ReturnRow[] = [
  { id: "ret-1", rmaCode: "RMA-2201", orderCode: "#10474", customerName: "Salma El Mansouri", productTitle: "Sérum Niacinamide 10% + Zinc", reason: "Damaged in transit", amount: 165, status: "requested" },
  { id: "ret-2", rmaCode: "RMA-2198", orderCode: "#10469", customerName: "Yasmine Tazi", productTitle: "Eau de Parfum Fleur d'Ambre", reason: "Changed mind", amount: 380, status: "approved" },
  { id: "ret-3", rmaCode: "RMA-2195", orderCode: "#10460", customerName: "Kenza Berrada", productTitle: "Crème Hydratante Barrière", reason: "Wrong item received", amount: 195, status: "refunded" },
  { id: "ret-4", rmaCode: "RMA-2190", orderCode: "#10452", customerName: "Nadia Alaoui", productTitle: "Nettoyant Doux Visage pH 5.5", reason: "Not as described", amount: 120, status: "rejected" },
  { id: "ret-5", rmaCode: "RMA-2188", orderCode: "#10448", customerName: "Hajar Bennani", productTitle: "Baume Réparateur Lèvres", reason: "Defective product", amount: 85, status: "refunded" },
  { id: "ret-6", rmaCode: "RMA-2181", orderCode: "#10440", customerName: "Imane Idrissi", productTitle: "Huile Sèche Éclat Visage", reason: "Changed mind", amount: 210, status: "approved" },
  { id: "ret-7", rmaCode: "RMA-2176", orderCode: "#10432", customerName: "Sofia Chraibi", productTitle: "Coffret Routine Hydratation", reason: "Changed mind", amount: 290, status: "requested" },
];

function StatusPill({ status }: { status: ReturnStatus }) {
  const styles: Record<ReturnStatus, string> = {
    requested: "bg-amber-50 text-amber-700",
    approved: "bg-blue-50 text-blue-700",
    refunded: "bg-emerald-50 text-emerald-700",
    rejected: "bg-rose-50 text-rose-700",
  };
  const dots: Record<ReturnStatus, string> = {
    requested: "bg-amber-500",
    approved: "bg-blue-500",
    refunded: "bg-emerald-500",
    rejected: "bg-rose-500",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${styles[status]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status]}`} />
      {status[0].toUpperCase() + status.slice(1)}
    </span>
  );
}

export default function AdminReturnsPage() {
  const [returnsList, setReturnsList] = useState<ReturnRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalSearch, setGlobalSearch] = useState("");
  const [returnSearch, setReturnSearch] = useState("");
  const [activeTab, setActiveTab] = useState<ReturnTab>("all");

  useEffect(() => {
    async function loadReturns() {
      setLoading(true);
      const { data, error } = await supabase
        .from("returns")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        setReturnsList(
          (data as DbReturnRecord[]).map((item, index) => ({
            id: item.id,
            rmaCode: (item.rma_code || `RMA-${2200 - index}`).trim(),
            orderCode: (item.order_code || `#${10470 - index}`).trim(),
            customerName: (item.customer_name || "Client Beautys").trim(),
            productTitle: (item.product_title || "Produit Beautys.ma").trim(),
            reason: (item.reason || "Customer request").trim(),
            amount: Number(item.amount ?? 0),
            status: normalizeStatus(item.status),
          })),
        );
      } else {
        setReturnsList(INITIAL_RETURNS);
      }
      setLoading(false);
    }
    void loadReturns();
  }, []);

  const counts = useMemo(() => {
    const result: Record<ReturnTab, number> = { all: returnsList.length, requested: 0, approved: 0, refunded: 0, rejected: 0 };
    let refundedAmount = 0;
    for (const item of returnsList) {
      result[item.status] += 1;
      if (item.status === "refunded") refundedAmount += item.amount;
    }
    return { ...result, refundedAmount, returnRate: result.all > 0 ? ((result.all / 290) * 100).toFixed(1) : "0.0" };
  }, [returnsList]);

  const filteredReturns = useMemo(() => {
    const query = `${returnSearch} ${globalSearch}`.trim().toLowerCase();
    return returnsList.filter((item) => {
      if (activeTab !== "all" && item.status !== activeTab) return false;
      if (!query) return true;
      return [item.rmaCode, item.orderCode, item.customerName, item.productTitle, item.reason]
        .some((value) => value.toLowerCase().includes(query));
    });
  }, [activeTab, globalSearch, returnSearch, returnsList]);

  const handleStatusChange = async (id: string, status: ReturnStatus) => {
    setReturnsList((previous) => previous.map((item) => item.id === id ? { ...item, status } : item));
    if (/^[0-9a-f-]{36}$/i.test(id)) {
      await supabase.from("returns").update({ status }).eq("id", id);
    }
  };

  const handleExportCsv = () => {
    const csv = [
      "Return,Order,Customer,Product,Reason,Amount,Status",
      ...filteredReturns.map((item) =>
        [item.rmaCode, item.orderCode, item.customerName, item.productTitle, item.reason, `${item.amount.toFixed(2)} DH`, item.status]
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(","),
      ),
    ].join("\n");
    const link = document.createElement("a");
    link.href = `data:text/csv;charset=utf-8,${encodeURI(csv)}`;
    link.download = "beautys-returns.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const tabs: { key: ReturnTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "requested", label: "Requested", count: counts.requested },
    { key: "approved", label: "Approved", count: counts.approved },
    { key: "refunded", label: "Refunded", count: counts.refunded },
    { key: "rejected", label: "Rejected", count: counts.rejected },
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
            <Link href="/" className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex">
              <span>🛍️</span><span>Beautys Store</span>
            </Link>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">R</div>
          </div>
        </header>

        <main className="flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">Returns</h1>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">Review return requests and process refunds.</p>
            </div>
            <button type="button" onClick={handleExportCsv} className="inline-flex cursor-pointer items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:self-auto">
              <span>↓</span><span>Export CSV</span>
            </button>
          </div>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon="↩" title="Total returns" value={loading ? "..." : String(counts.all)} subtitle="Last 30 days" />
            <StatCard icon="⏳" title="Pending approval" value={loading ? "..." : String(counts.requested)} subtitle="Needs review" amber />
            <StatCard icon="💵" title="Refunded amount" value={loading ? "..." : `${counts.refundedAmount.toFixed(2)} DH`} subtitle="This month" />
            <StatCard icon="%" title="Return rate" value={loading ? "..." : `${counts.returnRate}%`} subtitle="-0.3% vs last month" emerald />
          </section>

          <section className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              {tabs.map((tab) => (
                <button key={tab.key} type="button" onClick={() => setActiveTab(tab.key)} className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${activeTab === tab.key ? "bg-[#111827] text-white" : "bg-transparent text-slate-600 hover:bg-slate-100"}`}>
                  <span>{tab.label}</span><span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${activeTab === tab.key ? "bg-white/15 text-white" : "bg-slate-100 text-slate-600"}`}>{tab.count}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 sm:w-56">
              <span className="text-xs text-slate-400">🔍</span>
              <input value={returnSearch} onChange={(event) => setReturnSearch(event.target.value)} placeholder="Search by RMA, order or customer..." className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none" />
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200/70">
              <table className="w-full border-collapse text-left">
                <thead><tr className="border-b border-slate-200/70 bg-slate-50/90 text-[11px] font-semibold text-slate-500">
                  <th className="px-4 py-3">Return</th><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Product</th><th className="px-3 py-3">Reason</th><th className="px-3 py-3">Amount</th><th className="px-3 py-3">Status</th><th className="py-3 pl-2 pr-4 text-right"></th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {loading ? (
                    <tr><td colSpan={7} className="py-10 text-center text-slate-500">Loading returns...</td></tr>
                  ) : filteredReturns.length === 0 ? (
                    <tr><td colSpan={7} className="py-10 text-center text-slate-500">No return requests found.</td></tr>
                  ) : filteredReturns.map((item) => (
                    <tr key={item.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-4 py-3.5"><span className="font-mono font-bold text-indigo-600">{item.rmaCode}</span><p className="mt-0.5 font-mono text-[11px] text-slate-400">{item.orderCode}</p></td>
                      <td className="px-3 py-3.5"><div className="flex items-center gap-3"><div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-[11px] font-bold text-slate-700">{getInitials(item.customerName)}</div><span className="max-w-[180px] truncate font-semibold text-slate-900">{item.customerName}</span></div></td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-slate-700">{item.productTitle}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-slate-500">{item.reason}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 font-bold text-slate-900">{item.amount.toFixed(2)} DH</td>
                      <td className="whitespace-nowrap px-3 py-3.5"><StatusPill status={item.status} /></td>
                      <td className="whitespace-nowrap py-3.5 pl-2 pr-4 text-right">
                        {item.status === "requested" && (
                          <div className="inline-flex gap-1.5">
                            <button type="button" onClick={() => void handleStatusChange(item.id, "approved")} title="Approve return" className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 hover:text-emerald-700">✓</button>
                            <button type="button" onClick={() => void handleStatusChange(item.id, "rejected")} title="Reject return" className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-rose-50 hover:text-rose-700">✕</button>
                          </div>
                        )}
                        {item.status === "approved" && <button type="button" onClick={() => void handleStatusChange(item.id, "refunded")} title="Process refund" className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50">💳</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pt-1 text-xs text-slate-400">Showing {filteredReturns.length} of {returnsList.length} returns</div>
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

function StatCard({ icon, title, value, subtitle, amber, emerald }: { icon: string; title: string; value: string; subtitle: string; amber?: boolean; emerald?: boolean }) {
  return (
    <div className="flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-white p-5">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm ${amber ? "bg-amber-50 text-amber-600" : emerald ? "bg-pink-50 text-[#9D2E6B]" : "bg-slate-100 text-slate-600"}`}>{icon}</div>
      <div><p className="text-xs font-medium text-slate-500">{title}</p><p className="mt-1 text-2xl font-bold text-slate-900">{value}</p><p className={`mt-1 text-[11px] font-semibold ${amber ? "text-amber-600" : emerald ? "text-emerald-600" : "text-slate-400"}`}>{subtitle}</p></div>
    </div>
  );
}
