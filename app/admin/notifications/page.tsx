"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

interface NotificationSettingsState {
  // Store activity
  newOrders: boolean;
  orderCancellations: boolean;
  lowStockAlerts: boolean;
  newReviews: boolean;
  abandonedCarts: boolean;

  // Team & security
  newTeamMemberInvites: boolean;
  failedLoginAttempts: boolean;
  weeklyPerformanceSummary: boolean;

  // Marketing
  campaignPerformance: boolean;
  productAnnouncements: boolean;

  // Delivery method
  emailEnabled: boolean;
  emailAddress: string;
  pushEnabled: boolean;
  smsEnabled: boolean;
}

const DEFAULT_NOTIFICATIONS: NotificationSettingsState = {
  newOrders: true,
  orderCancellations: true,
  lowStockAlerts: true,
  newReviews: true,
  abandonedCarts: false,

  newTeamMemberInvites: true,
  failedLoginAttempts: true,
  weeklyPerformanceSummary: true,

  campaignPerformance: false,
  productAnnouncements: false,

  emailEnabled: true,
  emailAddress: "contact@beautys.ma",
  pushEnabled: true,
  smsEnabled: false,
};

function ToggleSwitch({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
        checked ? "bg-[#4F46E5]" : "bg-slate-200"
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

export default function AdminNotificationsPage() {
  const [settings, setSettings] = useState<NotificationSettingsState>(
    DEFAULT_NOTIFICATIONS
  );
  const [globalSearch, setGlobalSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    async function loadPreferences() {
      try {
        const localSaved = window.localStorage.getItem(
          "beautys_notification_preferences"
        );
        if (localSaved) {
          setSettings((prev) => ({ ...prev, ...JSON.parse(localSaved) }));
        }
      } catch {
        // تجاهل خطأ التخزين المحلي
      }

      const { data, error } = await supabase
        .from("notification_preferences")
        .select("*")
        .limit(1)
        .maybeSingle();

      if (!error && data && data.preferences) {
        setSettings((prev) => ({
          ...prev,
          ...(data.preferences as Partial<NotificationSettingsState>),
        }));
      }
    }

    loadPreferences();
  }, []);

  const toggleField = (
    key: keyof Omit<NotificationSettingsState, "emailAddress">
  ) => {
    setSavedToast(false);
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSavePreferences = async () => {
    setSaving(true);
    setSavedToast(false);

    try {
      window.localStorage.setItem(
        "beautys_notification_preferences",
        JSON.stringify(settings)
      );
    } catch {
      // تجاهل خطأ التخزين المحلي
    }

    await supabase.from("notification_preferences").upsert(
      [
        {
          id: "beautys-default",
          preferences: settings,
          updated_at: new Date().toISOString(),
        },
      ],
      { onConflict: "id" }
    );

    setSaving(false);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  const matchesSearch = (title: string, description: string) => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      title.toLowerCase().includes(q) || description.toLowerCase().includes(q)
    );
  };

  const storeActivityItems: {
    key: keyof Omit<NotificationSettingsState, "emailAddress">;
    title: string;
    description: string;
  }[] = [
    {
      key: "newOrders",
      title: "New orders",
      description: "Get notified when a new order is placed",
    },
    {
      key: "orderCancellations",
      title: "Order cancellations",
      description: "Get notified when a customer cancels",
    },
    {
      key: "lowStockAlerts",
      title: "Low stock alerts",
      description: "Get notified when a product falls below its reorder point",
    },
    {
      key: "newReviews",
      title: "New reviews",
      description: "Get notified when a customer leaves a review",
    },
    {
      key: "abandonedCarts",
      title: "Abandoned carts",
      description: "Daily summary of carts left at checkout",
    },
  ];

  const teamSecurityItems: {
    key: keyof Omit<NotificationSettingsState, "emailAddress">;
    title: string;
    description: string;
  }[] = [
    {
      key: "newTeamMemberInvites",
      title: "New team member invites",
      description: "Get notified when someone accepts an invite",
    },
    {
      key: "failedLoginAttempts",
      title: "Failed login attempts",
      description: "Get notified about suspicious sign-in activity",
    },
    {
      key: "weeklyPerformanceSummary",
      title: "Weekly performance summary",
      description: "A recap of revenue, orders and traffic every Monday",
    },
  ];

  const marketingItems: {
    key: keyof Omit<NotificationSettingsState, "emailAddress">;
    title: string;
    description: string;
  }[] = [
    {
      key: "campaignPerformance",
      title: "Campaign performance",
      description: "Get notified when a campaign finishes sending",
    },
    {
      key: "productAnnouncements",
      title: "Product announcements from Beautys",
      description: "Occasional emails about new dashboard features",
    },
  ];

  const visibleStoreItems = storeActivityItems.filter((item) =>
    matchesSearch(item.title, item.description)
  );
  const visibleTeamItems = teamSecurityItems.filter((item) =>
    matchesSearch(item.title, item.description)
  );
  const visibleMarketingItems = marketingItems.filter((item) =>
    matchesSearch(item.title, item.description)
  );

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

        {/* محتوى صفحة Notifications */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* العنوان وزر Save preferences */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Notifications
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Choose what you want to be notified about, and how.
              </p>
            </div>

            <div className="flex items-center gap-3 self-start sm:self-auto">
              {savedToast && (
                <span className="text-xs font-semibold text-emerald-600">
                  Preferences saved
                </span>
              )}
              <button
                type="button"
                onClick={handleSavePreferences}
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
              >
                <span>✓</span>
                <span>{saving ? "Saving..." : "Save preferences"}</span>
              </button>
            </div>
          </div>

          {/* شبكة العمود الرئيسي (يسار) و Delivery method (يمين) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* العمود الأيسر: Store activity + Team & security + Marketing */}
            <div className="xl:col-span-8 space-y-5">
              {/* Store activity */}
              {visibleStoreItems.length > 0 && (
                <section className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-6">
                  <h2 className="text-sm font-bold text-slate-900 mb-4">
                    Store activity
                  </h2>
                  <div className="divide-y divide-slate-100">
                    {visibleStoreItems.map((item) => (
                      <div
                        key={item.key}
                        className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {item.description}
                          </p>
                        </div>
                        <ToggleSwitch
                          checked={Boolean(settings[item.key])}
                          onChange={() => toggleField(item.key)}
                          ariaLabel={item.title}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Team & security */}
              {visibleTeamItems.length > 0 && (
                <section className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-6">
                  <h2 className="text-sm font-bold text-slate-900 mb-4">
                    Team &amp; security
                  </h2>
                  <div className="divide-y divide-slate-100">
                    {visibleTeamItems.map((item) => (
                      <div
                        key={item.key}
                        className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {item.description}
                          </p>
                        </div>
                        <ToggleSwitch
                          checked={Boolean(settings[item.key])}
                          onChange={() => toggleField(item.key)}
                          ariaLabel={item.title}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Marketing */}
              {visibleMarketingItems.length > 0 && (
                <section className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-6">
                  <h2 className="text-sm font-bold text-slate-900 mb-4">
                    Marketing
                  </h2>
                  <div className="divide-y divide-slate-100">
                    {visibleMarketingItems.map((item) => (
                      <div
                        key={item.key}
                        className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {item.description}
                          </p>
                        </div>
                        <ToggleSwitch
                          checked={Boolean(settings[item.key])}
                          onChange={() => toggleField(item.key)}
                          ariaLabel={item.title}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* العمود الأيمن: Delivery method */}
            <div className="xl:col-span-4">
              <section className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-6">
                <h2 className="text-sm font-bold text-slate-900 mb-4">
                  Delivery method
                </h2>

                <div className="divide-y divide-slate-100">
                  <div className="py-3.5 first:pt-1 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold text-slate-900">Email</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {settings.emailAddress}
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={settings.emailEnabled}
                      onChange={() => toggleField("emailEnabled")}
                      ariaLabel="Email delivery"
                    />
                  </div>

                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Push notifications
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        In this browser
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={settings.pushEnabled}
                      onChange={() => toggleField("pushEnabled")}
                      ariaLabel="Push notifications"
                    />
                  </div>

                  <div className="py-3.5 last:pb-1 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold text-slate-900">SMS</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Critical alerts only
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={settings.smsEnabled}
                      onChange={() => toggleField("smsEnabled")}
                      ariaLabel="SMS delivery"
                    />
                  </div>
                </div>
              </section>
            </div>
          </div>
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
