"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import AdminSidebar from "@/components/AdminSidebar";

interface ActivityEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  category: "Orders" | "Catalog" | "Marketing" | "System";
}

const INITIAL_LOGS: ActivityEntry[] = [
  {
    id: "act-1",
    actor: "Rachid Oulkadi",
    action: "Issued discount code",
    target: "BEAUTYS10",
    timestamp: "10 mins ago",
    category: "Marketing",
  },
  {
    id: "act-2",
    actor: "Salma El Mansouri",
    action: "Updated shipment status to In transit",
    target: "TRK-9841201",
    timestamp: "42 mins ago",
    category: "Orders",
  },
  {
    id: "act-3",
    actor: "Rachid Oulkadi",
    action: "Published new skincare product",
    target: "Sérum Niacinamide 10%",
    timestamp: "2 hours ago",
    category: "Catalog",
  },
  {
    id: "act-4",
    actor: "Kenza Berrada",
    action: "Sent recovery email for cart",
    target: "Salma El Mansouri",
    timestamp: "5 hours ago",
    category: "Marketing",
  },
  {
    id: "act-5",
    actor: "System",
    action: "Synced store catalog with Supabase",
    target: "beautys.ma",
    timestamp: "Yesterday",
    category: "System",
  },
];

export default function AdminActivityLogsPage() {
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return INITIAL_LOGS.filter((l) => {
      if (catFilter !== "all" && l.category !== catFilter) return false;
      if (q) {
        return (
          l.actor.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q) ||
          l.target.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [search, catFilter]);

  return (
    <div className="min-h-screen w-full bg-[#F7F8FA] text-slate-900 flex">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            Audit Trail
          </span>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span>🛍️</span>
            <span>Beautys Store</span>
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Activity Logs
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Track administrative changes and store events in real time.
            </p>
          </div>

          <section className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 w-full sm:w-60">
                <span className="text-xs text-slate-400">🔍</span>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search activity logs..."
                  className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
              >
                <option value="all">All categories</option>
                <option value="Orders">Orders</option>
                <option value="Catalog">Catalog</option>
                <option value="Marketing">Marketing</option>
                <option value="System">System</option>
              </select>
            </div>

            <div className="overflow-x-auto border border-slate-200/70 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-3">Action</th>
                    <th className="py-3 px-3">Target</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-4 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {item.actor}
                      </td>
                      <td className="py-3.5 px-3 text-slate-700">
                        {item.action}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-indigo-600 font-semibold">
                        {item.target}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                          {item.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-400">
                        {item.timestamp}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
