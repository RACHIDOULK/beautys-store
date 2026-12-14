"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

interface DbCampaign {
  id: string;
  name?: string | null;
  channel?: string | null;
  reach?: number | null;
  click_rate?: number | null;
  revenue?: number | null;
  status?: string | null;
  icon?: string | null;
  created_at?: string;
}

interface CampaignRow {
  id: string;
  name: string;
  channel: "Email" | "Ads" | "Social";
  reach: number;
  clickRate: number | null;
  revenue: number | null;
  status: "active" | "scheduled" | "completed" | "draft";
  icon: string;
}

type CampaignTab = "all" | "active" | "scheduled" | "completed" | "draft";

function normalizeChannel(raw?: string | null): "Email" | "Ads" | "Social" {
  const c = (raw || "").toLowerCase().trim();
  if (c.includes("ad")) return "Ads";
  if (c.includes("soc") || c.includes("insta") || c.includes("reel")) {
    return "Social";
  }
  return "Email";
}

function normalizeCampaignStatus(
  raw?: string | null
): "active" | "scheduled" | "completed" | "draft" {
  const s = (raw || "").toLowerCase().trim();
  if (s === "scheduled") return "scheduled";
  if (s === "completed" || s === "ended") return "completed";
  if (s === "draft") return "draft";
  return "active";
}

const INITIAL_BEAUTYS_CAMPAIGNS: CampaignRow[] = [
  {
    id: "cmp-1",
    name: "Winter Skincare Launch",
    channel: "Email",
    reach: 12400,
    clickRate: 24.8,
    revenue: 18420,
    status: "active",
    icon: "✉",
  },
  {
    id: "cmp-2",
    name: "Retargeting — Cart Abandoners",
    channel: "Ads",
    reach: 6850,
    clickRate: 18.2,
    revenue: 9190,
    status: "active",
    icon: "🎯",
  },
  {
    id: "cmp-3",
    name: "Salé & Rabat Express Teaser",
    channel: "Social",
    reach: 21300,
    clickRate: null,
    revenue: null,
    status: "scheduled",
    icon: "📣",
  },
  {
    id: "cmp-4",
    name: "VIP Early Access",
    channel: "Email",
    reach: 2140,
    clickRate: 31.6,
    revenue: 12720,
    status: "completed",
    icon: "👑",
  },
  {
    id: "cmp-5",
    name: "Summer Glow Recap",
    channel: "Email",
    reach: 9600,
    clickRate: 19.4,
    revenue: 7050,
    status: "completed",
    icon: "☀",
  },
  {
    id: "cmp-6",
    name: "New Arrivals — Sérums & Soins",
    channel: "Social",
    reach: 14200,
    clickRate: 15.1,
    revenue: 6880,
    status: "active",
    icon: "✨",
  },
  {
    id: "cmp-7",
    name: "Referral Program Push",
    channel: "Email",
    reach: 5300,
    clickRate: 22.7,
    revenue: 4940,
    status: "draft",
    icon: "👥",
  },
];

export default function AdminCampaignsPage() {
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalSearch, setGlobalSearch] = useState("");
  const [campaignSearch, setCampaignSearch] = useState("");
  const [activeTab, setActiveTab] = useState<CampaignTab>("all");
  const [channelFilter, setChannelFilter] = useState<string>("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formChannel, setFormChannel] = useState<"Email" | "Ads" | "Social">(
    "Email"
  );
  const [formReach, setFormReach] = useState("5000");
  const [formClickRate, setFormClickRate] = useState("20.0");
  const [formRevenue, setFormRevenue] = useState("4500");
  const [formStatus, setFormStatus] = useState<
    "active" | "scheduled" | "completed" | "draft"
  >("active");

  useEffect(() => {
    async function loadCampaigns() {
      setLoading(true);
      const { data, error } = await supabase
        .from("campaigns")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        const mapped = (data as DbCampaign[]).map((row, idx) => {
          const ch = normalizeChannel(row.channel);
          const defaultIcon =
            ch === "Ads" ? "🎯" : ch === "Social" ? "📣" : "✉";
          return {
            id: row.id || `cmp-${idx}`,
            name: (row.name || "Beautys Campaign").trim(),
            channel: ch,
            reach: Number(row.reach ?? 0),
            clickRate:
              row.click_rate === null || row.click_rate === undefined
                ? null
                : Number(row.click_rate),
            revenue:
              row.revenue === null || row.revenue === undefined
                ? null
                : Number(row.revenue),
            status: normalizeCampaignStatus(row.status),
            icon: (row.icon || defaultIcon).trim(),
          };
        });
        setCampaigns(mapped);
      } else {
        setCampaigns(INITIAL_BEAUTYS_CAMPAIGNS);
      }
      setLoading(false);
    }

    loadCampaigns();
  }, []);

  const stats = useMemo(() => {
    let active = 0;
    let scheduled = 0;
    let completed = 0;
    let draft = 0;
    let totalReach = 0;
    let clickSum = 0;
    let clickCount = 0;
    let totalRevenue = 0;

    for (const c of campaigns) {
      if (c.status === "active") active += 1;
      else if (c.status === "scheduled") scheduled += 1;
      else if (c.status === "completed") completed += 1;
      else if (c.status === "draft") draft += 1;

      totalReach += c.reach;
      if (typeof c.clickRate === "number" && !Number.isNaN(c.clickRate)) {
        clickSum += c.clickRate;
        clickCount += 1;
      }
      if (typeof c.revenue === "number" && !Number.isNaN(c.revenue)) {
        totalRevenue += c.revenue;
      }
    }

    const avgClickRate =
      clickCount > 0 ? (clickSum / clickCount).toFixed(1) : "0.0";

    return {
      all: campaigns.length,
      active,
      scheduled,
      completed,
      draft,
      totalReach,
      avgClickRate,
      totalRevenue,
    };
  }, [campaigns]);

  const filteredCampaigns = useMemo(() => {
    const q = `${campaignSearch} ${globalSearch}`.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (activeTab !== "all" && c.status !== activeTab) return false;
      if (channelFilter !== "all" && c.channel !== channelFilter) return false;
      if (q) {
        const match =
          c.name.toLowerCase().includes(q) ||
          c.channel.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [campaigns, campaignSearch, globalSearch, activeTab, channelFilter]);

  const openNewModal = () => {
    setEditingId(null);
    setFormName("");
    setFormChannel("Email");
    setFormReach("5000");
    setFormClickRate("21.5");
    setFormRevenue("4500");
    setFormStatus("active");
    setIsModalOpen(true);
  };

  const openEditModal = (c: CampaignRow) => {
    setEditingId(c.id);
    setFormName(c.name);
    setFormChannel(c.channel);
    setFormReach(String(c.reach));
    setFormClickRate(c.clickRate !== null ? String(c.clickRate) : "");
    setFormRevenue(c.revenue !== null ? String(c.revenue) : "");
    setFormStatus(c.status);
    setIsModalOpen(true);
  };

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    const reachNum = Math.max(0, Number(formReach || 0));
    const clickNum =
      formStatus === "scheduled" || formClickRate.trim() === ""
        ? null
        : Number(formClickRate);
    const revNum =
      formStatus === "scheduled" || formRevenue.trim() === ""
        ? null
        : Number(formRevenue);
    const iconStr =
      formChannel === "Ads" ? "🎯" : formChannel === "Social" ? "📣" : "✉";

    if (editingId) {
      setCampaigns((prev) =>
        prev.map((row) =>
          row.id === editingId
            ? {
                ...row,
                name: formName.trim(),
                channel: formChannel,
                reach: reachNum,
                clickRate: clickNum,
                revenue: revNum,
                status: formStatus,
                icon: iconStr,
              }
            : row
        )
      );

      await supabase
        .from("campaigns")
        .update({
          name: formName.trim(),
          channel: formChannel,
          reach: reachNum,
          click_rate: clickNum,
          revenue: revNum,
          status: formStatus,
          icon: iconStr,
        })
        .eq("id", editingId);
    } else {
      const created: CampaignRow = {
        id: `cmp-${Date.now()}`,
        name: formName.trim(),
        channel: formChannel,
        reach: reachNum,
        clickRate: clickNum,
        revenue: revNum,
        status: formStatus,
        icon: iconStr,
      };

      setCampaigns((prev) => [created, ...prev]);

      await supabase.from("campaigns").insert([
        {
          name: created.name,
          channel: created.channel,
          reach: created.reach,
          click_rate: created.clickRate,
          revenue: created.revenue,
          status: created.status,
          icon: created.icon,
        },
      ]);
    }

    setIsModalOpen(false);
  };

  const handleExportCsv = () => {
    const rows = filteredCampaigns.map((c) => [
      c.name,
      c.channel,
      c.reach,
      c.clickRate !== null ? `${c.clickRate.toFixed(1)}%` : "—",
      c.revenue !== null ? `${c.revenue.toLocaleString()} DH` : "—",
      c.status,
    ]);
    const csv =
      "data:text/csv;charset=utf-8," +
      [
        "Campaign,Channel,Reach,Click rate,Revenue,Status",
        ...rows.map((r) =>
          r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute("download", "beautys-campaigns.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStatusPill = (status: CampaignRow["status"]) => {
    if (status === "active") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Active
        </span>
      );
    }
    if (status === "scheduled") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Scheduled
        </span>
      );
    }
    if (status === "completed") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
          Completed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
        Draft
      </span>
    );
  };

  const tabs: { key: CampaignTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: stats.all },
    { key: "active", label: "Active", count: stats.active },
    { key: "scheduled", label: "Scheduled", count: stats.scheduled },
    { key: "completed", label: "Completed", count: stats.completed },
    { key: "draft", label: "Draft", count: stats.draft },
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

        {/* محتوى صفحة Campaigns */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* العنوان وزر Export CSV و + New campaign */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Campaigns
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Plan, launch and track marketing campaigns across channels.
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
                onClick={openNewModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>+</span>
                <span>New campaign</span>
              </button>
            </div>
          </div>

          {/* 4 بطاقات إحصائيات علوية كما في الصورة */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-sm shrink-0">
                📣
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Active campaigns
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : stats.active}
                </p>
                <p className="text-[11px] font-medium text-slate-400 mt-1">
                  Running now
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm shrink-0">
                👁
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Total reach
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : stats.totalReach.toLocaleString()}
                </p>
                <p className="text-[11px] font-semibold text-emerald-600 mt-1">
                  ↗ +9.2% vs last month
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center text-sm shrink-0">
                🖱
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Avg. click rate
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : `${stats.avgClickRate}%`}
                </p>
                <p className="text-[11px] font-semibold text-emerald-600 mt-1">
                  ↗ +2.1%
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-pink-50 text-[#9D2E6B] flex items-center justify-center text-sm shrink-0">
                👛
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Revenue attributed
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading
                    ? "..."
                    : `${stats.totalRevenue.toLocaleString()} DH`}
                </p>
                <p className="text-[11px] font-semibold text-emerald-600 mt-1">
                  This quarter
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

            {/* شريط البحث وفلترة القنوات */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 w-full sm:w-56">
                <span className="text-xs text-slate-400">🔍</span>
                <input
                  type="text"
                  value={campaignSearch}
                  onChange={(e) => setCampaignSearch(e.target.value)}
                  placeholder="Search campaigns..."
                  className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <select
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="all">All channels</option>
                <option value="Email">Email</option>
                <option value="Ads">Ads</option>
                <option value="Social">Social</option>
              </select>
            </div>

            {/* جدول الحملات */}
            <div className="overflow-x-auto border border-slate-200/70 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Campaign</th>
                    <th className="py-3 px-3">Channel</th>
                    <th className="py-3 px-3">Reach</th>
                    <th className="py-3 px-3">Click rate</th>
                    <th className="py-3 px-3">Revenue</th>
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
                        Loading campaigns...
                      </td>
                    </tr>
                  ) : filteredCampaigns.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-slate-500"
                      >
                        No campaigns found.
                      </td>
                    </tr>
                  ) : (
                    filteredCampaigns.map((cmp) => (
                      <tr
                        key={cmp.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200/70 flex items-center justify-center text-xs text-slate-700 shrink-0">
                              {cmp.icon}
                            </div>
                            <span className="font-semibold text-slate-900">
                              {cmp.name}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                          {cmp.channel}
                        </td>

                        <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                          {cmp.reach.toLocaleString()}
                        </td>

                        <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                          {cmp.clickRate !== null
                            ? `${cmp.clickRate.toFixed(1)}%`
                            : "—"}
                        </td>

                        <td className="py-3.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                          {cmp.revenue !== null
                            ? `${cmp.revenue.toLocaleString()} DH`
                            : "—"}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {renderStatusPill(cmp.status)}
                        </td>

                        <td className="py-3.5 pl-2 pr-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditModal(cmp)}
                            title="Edit campaign"
                            className="w-7 h-7 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 inline-flex items-center justify-center text-xs cursor-pointer"
                          >
                            ✎
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="pt-1 text-xs text-slate-400">
              Showing {filteredCampaigns.length} of {campaigns.length}{" "}
              campaigns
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

      {/* نافذة إنشاء / تعديل حملة */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCampaign}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {editingId ? "Edit campaign" : "New campaign"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Campaign name
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ex: Instagram Reels Skincare Push"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Channel
                  </label>
                  <select
                    value={formChannel}
                    onChange={(e) =>
                      setFormChannel(
                        e.target.value as "Email" | "Ads" | "Social"
                      )
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 bg-white"
                  >
                    <option value="Email">Email</option>
                    <option value="Ads">Ads</option>
                    <option value="Social">Social</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) =>
                      setFormStatus(
                        e.target.value as
                          | "active"
                          | "scheduled"
                          | "completed"
                          | "draft"
                      )
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="completed">Completed</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Reach
                  </label>
                  <input
                    type="number"
                    value={formReach}
                    onChange={(e) => setFormReach(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Click rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formClickRate}
                    onChange={(e) => setFormClickRate(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Revenue (DH)
                  </label>
                  <input
                    type="number"
                    value={formRevenue}
                    onChange={(e) => setFormRevenue(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                {editingId ? "Save changes" : "Create campaign"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
