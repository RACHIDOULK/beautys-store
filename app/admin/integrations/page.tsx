"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

interface IntegrationCardItem {
  id: string;
  name: string;
  description: string;
  connected: boolean;
  icon: string;
  iconBg: string;
  iconColor: string;
}

const INITIAL_INTEGRATIONS: IntegrationCardItem[] = [
  {
    id: "stripe",
    name: "Stripe",
    description: "Accept card payments and manage payouts",
    connected: true,
    icon: "💳",
    iconBg: "bg-slate-100",
    iconColor: "text-slate-700",
  },
  {
    id: "paypal",
    name: "PayPal",
    description: "Let customers pay with PayPal balance",
    connected: true,
    icon: "👛",
    iconBg: "bg-amber-50",
    iconColor: "text-amber-700",
  },
  {
    id: "mailchimp",
    name: "Mailchimp",
    description: "Sync customers to email marketing lists",
    connected: true,
    icon: "✉",
    iconBg: "bg-pink-50",
    iconColor: "text-[#9D2E6B]",
  },
  {
    id: "google-analytics",
    name: "Google Analytics",
    description: "Track storefront traffic and conversions",
    connected: true,
    icon: "📈",
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-700",
  },
  {
    id: "slack",
    name: "Slack",
    description: "Get order and inventory alerts in Slack",
    connected: false,
    icon: "#",
    iconBg: "bg-slate-100",
    iconColor: "text-slate-800",
  },
  {
    id: "zapier",
    name: "Zapier",
    description: "Connect Beautys.ma to 5,000+ other apps",
    connected: false,
    icon: "⚡",
    iconBg: "bg-amber-50",
    iconColor: "text-amber-700",
  },
  {
    id: "klaviyo",
    name: "Klaviyo",
    description: "Advanced email & SMS automation",
    connected: false,
    icon: "➤",
    iconBg: "bg-pink-50",
    iconColor: "text-[#9D2E6B]",
  },
  {
    id: "meta-pixel",
    name: "Meta Pixel",
    description: "Track ad conversions on Facebook & Instagram",
    connected: false,
    icon: "◎",
    iconBg: "bg-rose-50",
    iconColor: "text-rose-600",
  },
];

export default function AdminIntegrationsPage() {
  const [integrations, setIntegrations] =
    useState<IntegrationCardItem[]>(INITIAL_INTEGRATIONS);
  const [globalSearch, setGlobalSearch] = useState("");
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    async function loadIntegrations() {
      try {
        const localSaved = window.localStorage.getItem(
          "beautys_integrations_state"
        );
        if (localSaved) {
          const parsedMap = JSON.parse(localSaved) as Record<string, boolean>;
          setIntegrations((prev) =>
            prev.map((item) =>
              typeof parsedMap[item.id] === "boolean"
                ? { ...item, connected: parsedMap[item.id] }
                : item
            )
          );
        }
      } catch {
        // تجاهل خطأ التخزين المحلي
      }

      const { data, error } = await supabase
        .from("store_integrations")
        .select("integration_key, connected");

      if (!error && data && data.length > 0) {
        const dbMap: Record<string, boolean> = {};
        for (const row of data as {
          integration_key?: string;
          connected?: boolean;
        }[]) {
          if (row.integration_key && typeof row.connected === "boolean") {
            dbMap[row.integration_key] = row.connected;
          }
        }
        setIntegrations((prev) =>
          prev.map((item) =>
            typeof dbMap[item.id] === "boolean"
              ? { ...item, connected: dbMap[item.id] }
              : item
          )
        );
      }
    }

    loadIntegrations();
  }, []);

  const stats = useMemo(() => {
    const available = integrations.length;
    const connected = integrations.filter((i) => i.connected).length;
    return { available, connected };
  }, [integrations]);

  const filteredIntegrations = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return integrations;
    return integrations.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    );
  }, [integrations, globalSearch]);

  const handleToggleIntegration = async (id: string) => {
    setTogglingId(id);
    const currentIntegration = integrations.find((item) => item.id === id);
    if (!currentIntegration) {
      setTogglingId(null);
      return;
    }

    const nextConnected = !currentIntegration.connected;
    const updated = integrations.map((item) =>
      item.id === id ? { ...item, connected: nextConnected } : item
    );

    setIntegrations(updated);
    try {
      const stateMap: Record<string, boolean> = {};
      for (const item of updated) stateMap[item.id] = item.connected;
      window.localStorage.setItem(
        "beautys_integrations_state",
        JSON.stringify(stateMap)
      );
    } catch {
      // Local persistence is best effort.
    }

    try {
      await supabase.from("store_integrations").upsert(
        [
          {
            integration_key: id,
            connected: nextConnected,
            updated_at: new Date().toISOString(),
          },
        ],
        { onConflict: "integration_key" }
      );
    } catch {
      // Keep the local state when Supabase is unavailable.
    } finally {
      setTogglingId(null);
    }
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

        {/* محتوى صفحة Integrations */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* العنوان */}
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Integrations
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Connect the tools you already use to run your store.
            </p>
          </div>

          {/* بطاقتا الإحصائيات العلويتان كما في الصورة */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-sm shrink-0">
                🔌
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Available</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {stats.available}
                </p>
                <p className="text-[11px] font-medium text-slate-400 mt-1">
                  Integrations listed
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm shrink-0">
                ✓
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Connected</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {stats.connected}
                </p>
                <p className="text-[11px] font-medium text-slate-400 mt-1">
                  Active now
                </p>
              </div>
            </div>
          </section>

          {/* شبكة بطاقات التكاملات (3 أعمدة) */}
          <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredIntegrations.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-slate-200/80 rounded-xl p-5 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-9 h-9 rounded-lg ${item.iconBg} ${item.iconColor} flex items-center justify-center text-sm font-bold shrink-0`}
                    >
                      {item.icon}
                    </div>

                    {item.connected ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Connected
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                        Not connected
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      {item.name}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      {item.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={togglingId === item.id}
                  onClick={() => handleToggleIntegration(item.id)}
                  className={
                    item.connected
                      ? "w-full py-2 px-4 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
                      : "w-full py-2 px-4 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
                  }
                >
                  {item.connected ? "Disconnect" : "Connect"}
                </button>
              </div>
            ))}
          </section>
        </main>

        {/* الفوتر السفلي */}
        <footer className="px-4 sm:px-6 lg:px-8 py-4 border-t border-slate-200/70 bg-white/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>© 2026 Beautys.ma. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <Link href="/admin/settings" className="hover:text-slate-600">
              Privacy
            </Link>
            <Link href="/admin/settings" className="hover:text-slate-600">
              Terms
            </Link>
            <Link href="/admin/help-support" className="hover:text-slate-600">
              Help &amp; Support
            </Link>
            <span>v1.0.0</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
