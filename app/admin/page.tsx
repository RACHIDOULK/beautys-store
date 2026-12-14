"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";

interface DbOrder {
  id: string;
  order_code?: string | null;
  customer_name?: string | null;
  city?: string | null;
  order_items?: { product_title?: string | null }[] | null;
  created_at?: string | null;
  total_amount?: number | null;
  payment_method?: string | null;
  status?: string | null;
}

interface DbProduct {
  id: string | number;
  name?: string | null;
  title?: string | null;
  category?: string | null;
  price?: number | null;
  stock?: number | null;
  sales_count?: number | null;
  sku?: string | null;
}

interface RecentOrderRow {
  id: string;
  orderCode: string;
  customerName: string;
  productName: string;
  dateLabel: string;
  amount: number;
  paymentLabel: string;
  status: "Delivered" | "Processing" | "Shipped" | "Pending" | "Cancelled";
}

interface TopProductRow {
  id: string;
  title: string;
  category: string;
  revenue: number;
  salesCount: number;
  icon: string;
}

interface LowStockRow {
  id: string;
  title: string;
  sku: string;
  stock: number;
  maxStock: number;
  level: "Critical" | "Low";
}

type OverviewRange = "7d" | "30d" | "90d" | "365d";

const INITIAL_RECENT_ORDERS: RecentOrderRow[] = [
  {
    id: "ord-1",
    orderCode: "#10482",
    customerName: "Salma El Mansouri",
    productName: "Sérum Niacinamide 10% + Zinc",
    dateLabel: "Dec 14, 2026",
    amount: 249,
    paymentLabel: "COD • Salé",
    status: "Delivered",
  },
  {
    id: "ord-2",
    orderCode: "#10481",
    customerName: "Yasmine Tazi",
    productName: "Crème Hydratante Barrière",
    dateLabel: "Dec 14, 2026",
    amount: 185,
    paymentLabel: "COD • Rabat",
    status: "Processing",
  },
  {
    id: "ord-3",
    orderCode: "#10480",
    customerName: "Kenza Berrada",
    productName: "Eau de Parfum Fleur d'Ambre",
    dateLabel: "Dec 13, 2026",
    amount: 380,
    paymentLabel: "Card •• 8812",
    status: "Shipped",
  },
  {
    id: "ord-4",
    orderCode: "#10479",
    customerName: "Nadia Alaoui",
    productName: "Coffret Routine Éclat",
    dateLabel: "Dec 13, 2026",
    amount: 420,
    paymentLabel: "COD • Agdal",
    status: "Pending",
  },
  {
    id: "ord-5",
    orderCode: "#10478",
    customerName: "Hajar Bennani",
    productName: "Nettoyant Doux Visage pH 5.5",
    dateLabel: "Dec 12, 2026",
    amount: 120,
    paymentLabel: "COD • Hay Riad",
    status: "Cancelled",
  },
  {
    id: "ord-6",
    orderCode: "#10477",
    customerName: "Imane Idrissi",
    productName: "Huile Sèche Éclat Visage",
    dateLabel: "Dec 12, 2026",
    amount: 210,
    paymentLabel: "COD • Salé",
    status: "Delivered",
  },
];

const INITIAL_TOP_PRODUCTS: TopProductRow[] = [
  {
    id: "top-1",
    title: "Sérum Niacinamide 10% + Zinc",
    category: "Skincare",
    revenue: 59760,
    salesCount: 482,
    icon: "✨",
  },
  {
    id: "top-2",
    title: "Crème Hydratante Barrière",
    category: "Moisturizers",
    revenue: 45540,
    salesCount: 396,
    icon: "🧴",
  },
  {
    id: "top-3",
    title: "Eau de Parfum Fleur d'Ambre",
    category: "Fragrance",
    revenue: 57564,
    salesCount: 351,
    icon: "🌸",
  },
  {
    id: "top-4",
    title: "Coffret Routine Éclat",
    category: "Sets",
    revenue: 61550,
    salesCount: 287,
    icon: "🎁",
  },
  {
    id: "top-5",
    title: "Baume Réparateur Lèvres",
    category: "Lip Care",
    revenue: 19712,
    salesCount: 244,
    icon: "💄",
  },
];

const INITIAL_LOW_STOCK: LowStockRow[] = [
  {
    id: "low-1",
    title: "Baume Réparateur Lèvres",
    sku: "BTY-LP-2041",
    stock: 6,
    maxStock: 60,
    level: "Critical",
  },
  {
    id: "low-2",
    title: "Huile Sèche Éclat Visage",
    sku: "BTY-SK-1187",
    stock: 14,
    maxStock: 80,
    level: "Low",
  },
  {
    id: "low-3",
    title: "Sérum Niacinamide 10% + Zinc",
    sku: "BTY-SR-0932",
    stock: 18,
    maxStock: 120,
    level: "Low",
  },
  {
    id: "low-4",
    title: "Brume Fixatrice Visage",
    sku: "BTY-MS-3310",
    stock: 4,
    maxStock: 50,
    level: "Critical",
  },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (name.trim().slice(0, 2) || "CL").toUpperCase();
}

function normalizeOrderStatus(
  raw?: string | null
): RecentOrderRow["status"] {
  const s = (raw || "").toLowerCase().trim();
  if (s.includes("deliver") || s.includes("complet")) return "Delivered";
  if (s.includes("process") || s.includes("confirm")) return "Processing";
  if (s.includes("ship")) return "Shipped";
  if (s.includes("cancel")) return "Cancelled";
  return "Pending";
}

export default function AdminDashboardPage() {
  const router = useRouter();

  const [globalSearch, setGlobalSearch] = useState("");
  const [headerPeriod, setHeaderPeriod] = useState<"7d" | "30d" | "90d">("7d");
  const [chartRange, setChartRange] = useState<OverviewRange>("7d");

  const [recentOrders, setRecentOrders] =
    useState<RecentOrderRow[]>(INITIAL_RECENT_ORDERS);
  const [topProducts, setTopProducts] =
    useState<TopProductRow[]>(INITIAL_TOP_PRODUCTS);
  const [lowStockList, setLowStockList] =
    useState<LowStockRow[]>(INITIAL_LOW_STOCK);
  const [reorderedIds, setReorderedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.access_token) return;

        const headers = { Authorization: `Bearer ${session.access_token}` };
        const [ordersResponse, productsResponse] = await Promise.all([
          fetch("/api/admin/orders", { headers }),
          fetch("/api/admin/products", { headers }),
        ]);

        if (ordersResponse.ok) {
          const { orders } = (await ordersResponse.json()) as {
            orders?: DbOrder[];
          };
          if (orders?.length) {
            setRecentOrders(
              orders.slice(0, 6).map((o, idx) => ({
                id: o.id || `ord-${idx}`,
                orderCode: o.order_code || `#${o.id.slice(0, 8)}`,
                customerName: (o.customer_name || "Client Beautys").trim(),
                productName:
                  o.order_items
                    ?.map((item) => item.product_title)
                    .filter(Boolean)
                    .join(", ") || "Order items",
                dateLabel: o.created_at
                  ? new Date(o.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "2-digit",
                      year: "numeric",
                    })
                  : "—",
                amount: Number(o.total_amount ?? 0),
                paymentLabel: `${o.payment_method || "COD"}${
                  o.city ? ` • ${o.city}` : ""
                }`,
                status: normalizeOrderStatus(o.status),
              }))
            );
          }
        }

        if (!productsResponse.ok) return;
        const { products } = (await productsResponse.json()) as {
          products?: DbProduct[];
        };
        if (products?.length) {
          const prods = products;
          const sortedTop = [...prods]
            .sort(
              (a, b) =>
                Number(b.sales_count ?? 0) - Number(a.sales_count ?? 0)
            )
            .slice(0, 5)
            .map((p, i) => {
              const sales = Number(p.sales_count ?? 0);
              const price = Number(p.price ?? 0);
              return {
                id: String(p.id || `top-${i}`),
                title: (p.name || p.title || "Produit Beautys").trim(),
                category: (p.category || "Skincare").trim(),
                revenue: sales * price,
                salesCount: sales,
                icon: "✨",
              };
            });
          setTopProducts(sortedTop);

          const lowItems = prods
            .filter((p) => typeof p.stock === "number" && p.stock <= 20)
            .slice(0, 4)
            .map((p, i) => {
              const st = Math.max(0, Number(p.stock));
              const maxSt = Math.max(st + 20, 60);
              return {
                id: String(p.id || `low-${i}`),
                title: (p.name || p.title || "Produit Beautys").trim(),
                sku: (p.sku || `BTY-0${i + 1}40`).trim(),
                stock: st,
                maxStock: maxSt,
                level: (st <= 8 ? "Critical" : "Low") as "Critical" | "Low",
              };
            });
          setLowStockList(lowItems);
        }
      } catch (error) {
        console.error("Could not load admin dashboard data:", error);
      }
    }

    loadDashboardData();
  }, []);

  const filteredOrders = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return recentOrders;
    return recentOrders.filter(
      (o) =>
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q) ||
        o.status.toLowerCase().includes(q)
    );
  }, [recentOrders, globalSearch]);

  const kpis = useMemo(() => {
    const mult = headerPeriod === "7d" ? 1 : headerPeriod === "30d" ? 3.8 : 11.2;
    const revenue = Math.round(24545 * mult);
    const orders = Math.round(128 * mult);
    const newCustomers = Math.round(68 * mult);
    const aov = (192.4).toFixed(2);
    return {
      revenue: `${revenue.toLocaleString()} DH`,
      orders: orders.toLocaleString(),
      newCustomers: newCustomers.toLocaleString(),
      aov: `${aov} DH`,
    };
  }, [headerPeriod]);

  const chartSeries = useMemo(() => {
    const scale =
      chartRange === "7d"
        ? 1
        : chartRange === "30d"
          ? 1.15
          : chartRange === "90d"
            ? 1.32
            : 1.5;

    return [
      { label: "Mon", ordersBar: Math.round(145 * scale), revY: 72 },
      { label: "Tue", ordersBar: Math.round(162 * scale), revY: 58 },
      { label: "Wed", ordersBar: Math.round(138 * scale), revY: 84 },
      { label: "Thu", ordersBar: Math.round(176 * scale), revY: 46 },
      { label: "Fri", ordersBar: Math.round(192 * scale), revY: 32 },
      { label: "Sat", ordersBar: Math.round(215 * scale), revY: 22 },
      { label: "Sun", ordersBar: Math.round(252 * scale), revY: 18 },
    ];
  }, [chartRange]);

  const handleReorder = (id: string) => {
    setReorderedIds((prev) => ({ ...prev, [id]: true }));
    setLowStockList((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              stock: Math.min(item.maxStock, item.stock + 25),
              level: "Low",
            }
          : item
      )
    );
  };

  const renderOrderBadge = (status: RecentOrderRow["status"]) => {
    if (status === "Delivered") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Delivered
        </span>
      );
    }
    if (status === "Processing") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
          Processing
        </span>
      );
    }
    if (status === "Shipped") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
          Shipped
        </span>
      );
    }
    if (status === "Cancelled") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          Cancelled
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        Pending
      </span>
    );
  };

  const linePoints = chartSeries
    .map((pt, idx) => `${80 + idx * 145},${pt.revY}`)
    .join(" ");

  const areaPoints = `80,108 ${linePoints} ${80 + (chartSeries.length - 1) * 145},108`;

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

        {/* محتوى صفحة Dashboard */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* رأس الترحيب وزر الفترة و View report */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Welcome back, Rachid!
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Here&apos;s what&apos;s happening with your store today.
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              <select
                value={headerPeriod}
                onChange={(e) =>
                  setHeaderPeriod(e.target.value as "7d" | "30d" | "90d")
                }
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
              </select>

              <button
                type="button"
                onClick={() => router.push("/admin/analytics")}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>📄</span>
                <span>View report</span>
              </button>
            </div>
          </div>

          {/* 4 بطاقات KPI ملوّنة بخلفية ناعمة كما في الصورة */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* Total Revenue */}
            <div className="rounded-xl p-5 border border-rose-200/50 bg-[#FDF3F2] flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">
                  Total Revenue
                </span>
                <span className="text-sm text-slate-500">👛</span>
              </div>
              <p className="text-2xl font-bold text-slate-900">{kpis.revenue}</p>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold bg-emerald-100/80 text-emerald-700">
                  ↗ +14.9%
                </span>
                <span className="text-slate-400">vs last period</span>
              </div>
            </div>

            {/* Total Orders */}
            <div className="rounded-xl p-5 border border-emerald-200/50 bg-[#F2FBF5] flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">
                  Total Orders
                </span>
                <span className="text-sm text-slate-500">🛍️</span>
              </div>
              <p className="text-2xl font-bold text-slate-900">{kpis.orders}</p>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold bg-emerald-100/80 text-emerald-700">
                  ↗ +8.2%
                </span>
                <span className="text-slate-400">+97 orders</span>
              </div>
            </div>

            {/* New Customers */}
            <div className="rounded-xl p-5 border border-indigo-200/50 bg-[#F3F5FE] flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">
                  New Customers
                </span>
                <span className="text-sm text-slate-500">👥</span>
              </div>
              <p className="text-2xl font-bold text-slate-900">
                {kpis.newCustomers}
              </p>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold bg-emerald-100/80 text-emerald-700">
                  ↗ +12.4%
                </span>
                <span className="text-slate-400">+75 this week</span>
              </div>
            </div>

            {/* Average Order Value */}
            <div className="rounded-xl p-5 border border-fuchsia-200/50 bg-[#FDF3FA] flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">
                  Average Order Value
                </span>
                <span className="text-sm text-slate-500">💳</span>
              </div>
              <p className="text-2xl font-bold text-slate-900">{kpis.aov}</p>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold bg-emerald-100/80 text-emerald-700">
                  ↗ +5.7%
                </span>
                <span className="text-slate-400">+10.35 DH</span>
              </div>
            </div>
          </section>

          {/* Sales Overview */}
          <section className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-slate-900">
                Sales Overview
              </h2>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div className="flex items-center gap-3 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#4338CA]" />
                    Revenue
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#A5B4FC]" />
                    Orders
                  </span>
                </div>

                <div className="inline-flex items-center bg-slate-100/80 p-0.5 rounded-lg border border-slate-200/60">
                  {(
                    [
                      { key: "7d", label: "7 days" },
                      { key: "30d", label: "30 days" },
                      { key: "90d", label: "3 months" },
                      { key: "365d", label: "12 months" },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => setChartRange(btn.key)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        chartRange === btn.key
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 1000 220"
                className="w-full min-w-[640px] h-52 select-none"
              >
                <defs>
                  <linearGradient id="revAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366F1" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#6366F1" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {[20, 56, 92, 128, 164].map((yPos, idx) => (
                  <line
                    key={idx}
                    x1="45"
                    y1={yPos}
                    x2="965"
                    y2={yPos}
                    stroke="#F1F5F9"
                    strokeWidth="1"
                  />
                ))}

                {chartSeries.map((pt, idx) => {
                  const xCenter = 80 + idx * 145;
                  const barHeight = Math.min(145, Math.round(pt.ordersBar * 0.55));
                  const barY = 178 - barHeight;
                  return (
                    <g key={pt.label}>
                      <rect
                        x={xCenter - 11}
                        y={barY}
                        width="22"
                        height={barHeight}
                        rx="4"
                        fill="#C7D2FE"
                        opacity="0.85"
                      />
                      <text
                        x={xCenter}
                        y="200"
                        textAnchor="middle"
                        className="fill-slate-400 text-[11px]"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}

                <polygon points={areaPoints} fill="url(#revAreaGrad)" />
                <polyline
                  fill="none"
                  stroke="#3730A3"
                  strokeWidth="2.2"
                  points={linePoints}
                />
              </svg>
            </div>
          </section>

          {/* الصف الأوسط: Recent Orders (7 أعمدة) + Top Selling Products (5 أعمدة) */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Recent Orders */}
            <div className="xl:col-span-7 bg-white border border-slate-200/80 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Recent Orders
                </h2>
                <Link
                  href="/admin/orders"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  View all orders
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-400">
                      <th className="py-2.5 pr-2">Order</th>
                      <th className="py-2.5 px-2">Customer</th>
                      <th className="py-2.5 px-2">Product</th>
                      <th className="py-2.5 px-2">Date</th>
                      <th className="py-2.5 px-2">Amount</th>
                      <th className="py-2.5 px-2">Payment</th>
                      <th className="py-2.5 pl-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-2 font-mono font-bold text-slate-800 whitespace-nowrap">
                          {ord.orderCode}
                        </td>
                        <td className="py-3 px-2 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0">
                              {getInitials(ord.customerName)}
                            </div>
                            <span className="font-medium text-slate-800">
                              {ord.customerName}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-slate-600 max-w-[140px] truncate">
                          {ord.productName}
                        </td>
                        <td className="py-3 px-2 text-slate-400 whitespace-nowrap">
                          {ord.dateLabel}
                        </td>
                        <td className="py-3 px-2 font-bold text-slate-900 whitespace-nowrap">
                          {ord.amount.toFixed(2)} DH
                        </td>
                        <td className="py-3 px-2 text-slate-500 whitespace-nowrap">
                          {ord.paymentLabel}
                        </td>
                        <td className="py-3 pl-2 text-right whitespace-nowrap">
                          {renderOrderBadge(ord.status)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Top Selling Products */}
            <div className="xl:col-span-5 bg-white border border-slate-200/80 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Top Selling Products
                </h2>
                <Link
                  href="/admin/products"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  View all products
                </Link>
              </div>

              <div className="divide-y divide-slate-100">
                {topProducts.map((prod) => (
                  <div
                    key={prod.id}
                    className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200/70 flex items-center justify-center text-xs shrink-0">
                        {prod.icon}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {prod.title}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {prod.category}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-slate-900">
                        {prod.revenue.toLocaleString()} DH
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {prod.salesCount} sales
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* الصف السفلي: Customer Overview (5 أعمدة) + Low Stock Products (7 أعمدة) */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Customer Overview */}
            <div className="xl:col-span-5 bg-white border border-slate-200/80 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Customer Overview
                </h2>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                  ↗ +12.4% growth
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="border border-slate-200/80 rounded-lg p-3.5">
                  <p className="text-[11px] text-slate-500">New customers</p>
                  <p className="text-xl font-bold text-slate-900 mt-1">
                    {kpis.newCustomers}
                  </p>
                </div>
                <div className="border border-slate-200/80 rounded-lg p-3.5">
                  <p className="text-[11px] text-slate-500">
                    Returning customers
                  </p>
                  <p className="text-xl font-bold text-slate-900 mt-1">1,129</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">New vs. returning</span>
                  <span className="font-semibold text-slate-700">
                    38% / 62%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                  <div className="h-full w-[38%] bg-[#4338CA] rounded-full" />
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Customer growth</span>
                  <span className="font-semibold text-emerald-600">
                    ↗ +12.4%
                  </span>
                </div>
                <div className="h-16 rounded-lg bg-emerald-50/50 px-2 pt-2 flex items-end">
                  <svg viewBox="0 0 300 50" className="w-full h-12">
                    <polyline
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="2"
                      points="5,42 75,35 145,27 215,18 295,8"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* Low Stock Products */}
            <div className="xl:col-span-7 bg-white border border-slate-200/80 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Low Stock Products
                </h2>
                <Link
                  href="/admin/inventory"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Manage Inventory
                </Link>
              </div>

              <div className="divide-y divide-slate-100">
                {lowStockList.map((item) => {
                  const pct = Math.min(
                    100,
                    Math.max(8, Math.round((item.stock / item.maxStock) * 100))
                  );
                  const isCrit = item.level === "Critical";
                  return (
                    <div
                      key={item.id}
                      className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono">
                          {item.sku}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        <div className="hidden sm:flex items-center gap-2">
                          <div className="w-20 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isCrit ? "bg-rose-500" : "bg-amber-400"
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-[11px] text-slate-400 whitespace-nowrap">
                            {item.stock} / {item.maxStock} units
                          </span>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            isCrit
                              ? "bg-rose-50 text-rose-600"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isCrit ? "bg-rose-500" : "bg-amber-400"
                            }`}
                          />
                          {item.level}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleReorder(item.id)}
                          className="px-3 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          {reorderedIds[item.id] ? "Ordered" : "Reorder"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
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
