"use client";

import React, { useState } from "react";
import Link from "next/link";
import AdminSidebar from "@/components/AdminSidebar";

interface IntegrationItem {
  id: string;
  name: string;
  category: string;
  description: string;
  connected: boolean;
  icon: string;
}

const INITIAL_INTEGRATIONS: IntegrationItem[] = [
  {
    id: "int-1",
    name: "Supabase",
    category: "Database & Auth",
    description: "Real-time PostgreSQL database for orders, products, and inventory.",
    connected: true,
    icon: "⚡",
  },
  {
    id: "int-2",
    name: "Vercel",
    category: "Hosting & Deployment",
    description: "Continuous deployment and edge hosting for Beautys.ma.",
    connected: true,
    icon: "▲",
  },
  {
    id: "int-3",
    name: "WhatsApp Business",
    category: "Customer Support",
    description: "Send order confirmations and delivery updates to customers.",
    connected: true,
    icon: "💬",
  },
  {
    id: "int-4",
    name: "Instagram Shop",
    category: "Social Commerce",
    description: "Sync beauty products and reels promotions with Instagram.",
    connected: false,
    icon: "📸",
  },
];

export default function AdminIntegrationsPage() {
  const [items, setItems] = useState<IntegrationItem[]>(INITIAL_INTEGRATIONS);

  const toggleConnect = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, connected: !item.connected } : item
      )
    );
  };

  return (
    <div className="min-h-screen w-full bg-[#F7F8FA] text-slate-900 flex">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            Connected Apps &amp; Services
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
              Integrations
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Connect external tools and services with Beautys.ma.
            </p>
          </div>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-slate-200/80 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-base font-bold">
                      {item.icon}
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">
                        {item.name}
                      </h2>
                      <p className="text-[11px] text-slate-400">
                        {item.category}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      item.connected
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        item.connected ? "bg-emerald-500" : "bg-slate-400"
                      }`}
                    />
                    {item.connected ? "Connected" : "Disconnected"}
                  </span>
                </div>

                <p className="text-xs text-slate-500">{item.description}</p>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => toggleConnect(item.id)}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    {item.connected ? "Disconnect" : "Connect"}
                  </button>
                </div>
              </div>
            ))}
          </section>
        </main>
      </div>
    </div>
  );
}
