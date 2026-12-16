"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import AdminLiveDeliveryButton from "@/components/AdminLiveDeliveryButton";
import AdminSidebar from "@/components/AdminSidebar";
import { supabase } from "@/lib/supabase";

type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered";
type FilterTab =
  | "all"
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";
type PaymentFilter = "all" | "paid" | "unpaid" | "refunded";
type SortOrder = "newest" | "oldest" | "high" | "low";

type AdminOrderItem = {
  id: number;
  product_title: string;
  quantity: number;
  unit_price: number;
};

type AdminOrder = {
  id: string;
  created_at: string;
  total_amount: number | null;
  status: string;
  customer_name: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  coupon_code: string | null;
  discount_amount: number | null;
  order_items?: AdminOrderItem[] | null;
};

type OrdersApiResponse = {
  orders?: AdminOrder[];
  error?: string;
};

const PAGE_SIZE = 10;

function normalizeStatusKey(status?: string | null): FilterTab | "other" {
  const value = (status || "").toLowerCase().trim();
  if (value === "pending") return "pending";
  if (value === "processing" || value === "confirmed") return "processing";
  if (value === "shipped" || value === "en_route") return "shipped";
  if (value === "delivered") return "delivered";
  if (value === "cancelled" || value === "canceled") return "cancelled";
  return "other";
}

function getPaymentStatus(order: AdminOrder): PaymentFilter {
  const status = normalizeStatusKey(order.status);
  if (status === "cancelled") return "refunded";
  return status === "delivered" ? "paid" : "unpaid";
}

function formatOrderDate(dateValue: string): string {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return dateValue;
  return `${date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })}, ${date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  })}`;
}

function getInitials(name?: string | null): string {
  const parts = (name || "CL").trim().split(/\s+/);
  if (parts.length > 1) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0] || "CL").slice(0, 2).toUpperCase();
}

function getEditableStatus(status: string): string {
  const value = status.toLowerCase();
  if (value === "processing") return "confirmed";
  if (value === "en_route") return "shipped";
  return value;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [inspectedOrder, setInspectedOrder] = useState<AdminOrder | null>(null);
  const globalSearchRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    let active = true;

    const fetchOrders = async () => {
      setLoading(true);
      setMessage("");
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (!session) {
          router.replace("/admin/login");
          return;
        }

        const response = await fetch("/api/admin/orders", {
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: "no-store",
        });
        const result = (await response.json()) as OrdersApiResponse;

        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }
        if (response.status === 403) {
          router.replace("/");
          return;
        }
        if (!response.ok) {
          throw new Error(result.error ?? "تعذر تحميل الطلبات.");
        }
        if (!Array.isArray(result.orders)) {
          throw new Error("استجابة غير صالحة من خادم الطلبات.");
        }

        if (active) setOrders(result.orders);
      } catch (error) {
        console.error("Could not load admin orders:", error);
        if (active) {
          setMessage(
            error instanceof Error ? error.message : "تعذر تحميل الطلبات.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchOrders();
    return () => {
      active = false;
    };
  }, [router, refreshKey]);

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        event.key === "/" &&
        !(target instanceof HTMLInputElement) &&
        !(target instanceof HTMLTextAreaElement) &&
        !(target instanceof HTMLElement && target.isContentEditable)
      ) {
        event.preventDefault();
        globalSearchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  const counts = useMemo(() => {
    const result: Record<FilterTab, number> = {
      all: orders.length,
      pending: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const order of orders) {
      const status = normalizeStatusKey(order.status);
      if (status !== "other" && status !== "all") result[status] += 1;
    }
    return result;
  }, [orders]);

  const totalRevenue = useMemo(
    () =>
      orders
        .filter((order) => normalizeStatusKey(order.status) !== "cancelled")
        .reduce((sum, order) => sum + Number(order.total_amount || 0), 0),
    [orders],
  );
  const awaitingFulfilment = counts.pending + counts.processing;
  const refundRate =
    orders.length === 0
      ? "0.0%"
      : `${((counts.cancelled / orders.length) * 100).toFixed(1)}%`;

  const filteredOrders = useMemo(() => {
    const searchTerms = [orderSearch, globalSearch]
      .map((term) => term.trim().toLowerCase())
      .filter(Boolean);

    const filtered = orders.filter((order) => {
      const status = normalizeStatusKey(order.status);
      if (activeTab !== "all" && status !== activeTab) return false;
      if (paymentFilter !== "all" && getPaymentStatus(order) !== paymentFilter) {
        return false;
      }

      const searchableValues = [
        order.id.toLowerCase(),
        order.id.slice(0, 8).toLowerCase(),
        (order.customer_name || "").toLowerCase(),
        (order.phone || "").toLowerCase(),
        (order.city || "").toLowerCase(),
        (order.address || "").toLowerCase(),
      ];
      return searchTerms.every((term) =>
        searchableValues.some((value) => value.includes(term)),
      );
    });

    return filtered.sort((a, b) => {
      if (sortOrder === "high" || sortOrder === "low") {
        const difference =
          Number(a.total_amount || 0) - Number(b.total_amount || 0);
        return sortOrder === "high" ? -difference : difference;
      }
      const difference =
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return sortOrder === "newest" ? -difference : difference;
    });
  }, [orders, orderSearch, globalSearch, activeTab, paymentFilter, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrders = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredOrders.slice(start, start + PAGE_SIZE);
  }, [filteredOrders, safePage]);
  const allVisibleSelected =
    paginatedOrders.length > 0 &&
    paginatedOrders.every((order) => selectedIds.includes(order.id));
  const startIndex =
    filteredOrders.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredOrders.length);
  const shippedOrderIds = orders
    .filter((order) => normalizeStatusKey(order.status) === "shipped")
    .map((order) => order.id);

  const tabs: { key: FilterTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "pending", label: "Pending", count: counts.pending },
    { key: "processing", label: "Processing", count: counts.processing },
    { key: "shipped", label: "Shipped", count: counts.shipped },
    { key: "delivered", label: "Delivered", count: counts.delivered },
    { key: "cancelled", label: "Cancelled", count: counts.cancelled },
  ];

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    setMessage("");
    setUpdatingOrderId(orderId);
    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session) {
        router.replace("/admin/login");
        return;
      }

      const response = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ orderId, status }),
      });
      const result = (await response.json()) as OrdersApiResponse;
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (response.status === 403) {
        router.replace("/");
        return;
      }
      if (!response.ok) {
        throw new Error(result.error ?? "تعذر تحديث حالة الطلب.");
      }

      setOrders((current) =>
        current.map((order) =>
          order.id === orderId ? { ...order, status } : order,
        ),
      );
      setInspectedOrder((current) =>
        current?.id === orderId ? { ...current, status } : current,
      );
    } catch (error) {
      console.error("Could not update admin order status:", error);
      setMessage(
        error instanceof Error ? error.message : "تعذر تحديث حالة الطلب.",
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((previous) =>
        previous.filter(
          (id) => !paginatedOrders.some((order) => order.id === id),
        ),
      );
    } else {
      setSelectedIds((previous) =>
        Array.from(
          new Set([...previous, ...paginatedOrders.map((order) => order.id)]),
        ),
      );
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((selectedId) => selectedId !== id)
        : [...previous, id],
    );
  };

  const handleExportCsv = () => {
    const rows = filteredOrders.map((order) => [
      `#${order.id.slice(0, 8).toUpperCase()}`,
      order.customer_name || "",
      order.phone || "",
      order.city || "",
      `${Number(order.total_amount || 0)} DH`,
      order.status,
      order.created_at,
    ]);
    const quote = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const csv = [
      ["Order ID", "Customer", "Phone", "City", "Total", "Status", "Date"]
        .map(quote)
        .join(","),
      ...rows.map((row) => row.map(quote).join(",")),
    ].join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "beautys-orders.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const renderStatusPill = (status: string) => {
    const statusKey = normalizeStatusKey(status);
    const styles: Record<string, string> = {
      pending: "bg-amber-50 text-amber-700 border-amber-200/80",
      processing: "bg-blue-50 text-blue-700 border-blue-200/80",
      shipped: "bg-purple-50 text-purple-700 border-purple-200/80",
      delivered: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      cancelled: "bg-rose-50 text-rose-700 border-rose-200/80",
    };
    const labels: Record<string, string> = {
      pending: "Pending",
      processing: "Processing",
      shipped: "Shipped",
      delivered: "Delivered",
      cancelled: "Cancelled",
    };
    const key = statusKey === "other" ? "pending" : statusKey;
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${styles[key]}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {statusKey === "other" ? status : labels[key]}
      </span>
    );
  };

  const renderPaymentCell = (order: AdminOrder) => {
    const paymentStatus = getPaymentStatus(order);
    const paymentStyles: Record<PaymentFilter, string> = {
      all: "",
      paid: "bg-emerald-50 text-emerald-700",
      unpaid: "bg-amber-50 text-amber-700",
      refunded: "bg-slate-100 text-slate-600",
    };
    const paymentLabels: Record<PaymentFilter, string> = {
      all: "",
      paid: "Paid",
      unpaid: "Unpaid",
      refunded: "Refunded",
    };
    return (
      <div className="space-y-1">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${paymentStyles[paymentStatus]}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          {paymentLabels[paymentStatus]}
        </span>
        <p className="text-[11px] text-slate-400">Cash on Delivery</p>
      </div>
    );
  };

  const selectedStatus = inspectedOrder
    ? getEditableStatus(inspectedOrder.status)
    : "pending";
  const supportedStatusValues = [
    "pending",
    "confirmed",
    "shipped",
    "delivered",
  ];

  return (
    <div className="flex min-h-screen w-full bg-[#F7F8FA] text-slate-900">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200/80 bg-white px-4 py-3 sm:px-6 lg:px-8">
          <label className="flex w-full max-w-xs items-center gap-2 rounded-lg border border-slate-200/60 bg-slate-100/90 px-3 py-1.5">
            <span aria-hidden="true" className="text-xs text-slate-400">
              🔍
            </span>
            <input
              ref={globalSearchRef}
              type="search"
              value={globalSearch}
              onChange={(event) => {
                setGlobalSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search anything..."
              aria-label="Search all orders"
              className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
            <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-400">
              /
            </span>
          </label>

          <Link
            href="/"
            className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
          >
            <span aria-hidden="true">🛍️</span>
            Beautys Store
          </Link>
        </header>

        <main className="flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Orders
              </h1>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                Track, fulfil and manage every order from one place.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredOrders.length === 0}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span aria-hidden="true">↓</span>
                Export CSV
              </button>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
              >
                <span aria-hidden="true">+</span>
                New order
              </Link>
            </div>
          </div>

          {message && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {message}
            </div>
          )}

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200/80 bg-white p-5">
              <span className="text-xs font-medium text-slate-500">
                Total orders
              </span>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {loading ? "..." : orders.length}
              </p>
              <p className="mt-2 text-[11px] font-semibold text-emerald-600">
                {totalRevenue.toLocaleString()} DH total revenue
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-5">
              <span className="text-xs font-medium text-slate-500">
                Awaiting fulfilment
              </span>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {loading ? "..." : awaitingFulfilment}
              </p>
              <p className="mt-2 text-[11px] font-medium text-slate-400">
                {counts.shipped} currently shipped
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-5">
              <span className="text-xs font-medium text-slate-500">
                Avg. fulfilment time
              </span>
              <p className="mt-2 text-2xl font-bold text-slate-900">—</p>
              <p className="mt-2 text-[11px] font-medium text-slate-400">
                Delivery time data unavailable
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-5">
              <span className="text-xs font-medium text-slate-500">
                Refund rate
              </span>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {loading ? "..." : refundRate}
              </p>
              <p className="mt-2 text-[11px] font-semibold text-rose-500">
                {counts.cancelled} cancelled orders
              </p>
            </div>
          </section>

          <AdminLiveDeliveryButton orderIds={shippedOrderIds} />

          <section className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              {tabs.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.key);
                      setCurrentPage(1);
                    }}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[#111827] text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {tab.label}
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                        active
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

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 sm:w-72">
                <span aria-hidden="true" className="text-xs text-slate-400">
                  🔍
                </span>
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(event) => {
                    setOrderSearch(event.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search by order ID, customer"
                  aria-label="Search by order or customer"
                  className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </label>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={paymentFilter}
                  onChange={(event) => {
                    setPaymentFilter(event.target.value as PaymentFilter);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by payment status"
                  className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:outline-none"
                >
                  <option value="all">All payments</option>
                  <option value="paid">Paid</option>
                  <option value="unpaid">Unpaid</option>
                  <option value="refunded">Refunded</option>
                </select>

                <select
                  value={sortOrder}
                  onChange={(event) =>
                    setSortOrder(event.target.value as SortOrder)
                  }
                  aria-label="Sort orders"
                  className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:outline-none"
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="high">Total: High to low</option>
                  <option value="low">Total: Low to high</option>
                </select>
                <button
                  type="button"
                  onClick={() => setRefreshKey((key) => key + 1)}
                  disabled={loading}
                  className="h-9 cursor-pointer rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-50"
                >
                  {loading ? "Loading..." : "Refresh"}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200/70">
              <table className="w-full min-w-[980px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200/70 bg-slate-50/90 text-[11px] font-semibold text-slate-500">
                    <th className="w-10 py-3 pl-4 pr-2">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAll}
                        aria-label="Select all visible orders"
                        className="cursor-pointer rounded border-slate-300"
                      />
                    </th>
                    <th className="px-3 py-3">Order</th>
                    <th className="px-3 py-3">Customer</th>
                    <th className="px-3 py-3">Items</th>
                    <th className="px-3 py-3">Total</th>
                    <th className="px-3 py-3">Payment</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="py-3 pl-2 pr-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center text-slate-500"
                      >
                        Loading orders...
                      </td>
                    </tr>
                  ) : paginatedOrders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center text-slate-500"
                      >
                        No orders found matching your filters.
                      </td>
                    </tr>
                  ) : (
                    paginatedOrders.map((order) => {
                      const items = order.order_items ?? [];
                      const quantity = items.reduce(
                        (sum, item) => sum + item.quantity,
                        0,
                      );
                      const firstItem = items[0];
                      return (
                        <tr
                          key={order.id}
                          className="transition-colors hover:bg-slate-50/70"
                        >
                          <td className="py-3.5 pl-4 pr-2">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(order.id)}
                              onChange={() => toggleSelectOne(order.id)}
                              aria-label={`Select order ${order.id}`}
                              className="cursor-pointer rounded border-slate-300"
                            />
                          </td>
                          <td className="px-3 py-3.5">
                            <button
                              type="button"
                              onClick={() => setInspectedOrder(order)}
                              className="cursor-pointer text-left font-mono font-semibold text-indigo-600 hover:underline"
                            >
                              #{order.id.slice(0, 8).toUpperCase()}
                            </button>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {formatOrderDate(order.created_at)}
                            </p>
                          </td>
                          <td className="px-3 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-[11px] font-bold text-slate-700">
                                {getInitials(order.customer_name)}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-slate-900">
                                  {order.customer_name || "Client Beautys"}
                                </p>
                                <p className="truncate text-[11px] text-slate-400">
                                  {order.phone || order.city || "—"}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3.5">
                            <p className="font-medium text-slate-800">
                              {quantity || "—"}{" "}
                              {quantity === 1 ? "item" : "items"}
                            </p>
                            <p className="max-w-[180px] truncate text-[11px] text-slate-400">
                              {firstItem?.product_title || order.city || "—"}
                              {items.length > 1
                                ? ` +${items.length - 1} more`
                                : ""}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3.5 font-bold text-slate-900">
                            {Number(order.total_amount || 0).toFixed(2)} DH
                          </td>
                          <td className="whitespace-nowrap px-3 py-3.5">
                            {renderPaymentCell(order)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3.5">
                            {renderStatusPill(order.status)}
                          </td>
                          <td className="py-3.5 pl-2 pr-4 text-right">
                            <button
                              type="button"
                              onClick={() => setInspectedOrder(order)}
                              title="View order details"
                              aria-label={`View order ${order.id}`}
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-xs text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                            >
                              👁
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-500">
              <p>
                Showing{" "}
                <span className="font-semibold text-slate-800">
                  {startIndex}
                </span>{" "}
                to{" "}
                <span className="font-semibold text-slate-800">{endIndex}</span>{" "}
                of{" "}
                <span className="font-semibold text-slate-800">
                  {filteredOrders.length}
                </span>{" "}
                orders
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  aria-label="Previous page"
                  className="h-8 w-8 cursor-pointer rounded-lg border border-slate-200 bg-white text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ‹
                </button>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                  (page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      aria-current={safePage === page ? "page" : undefined}
                      className={`h-8 w-8 cursor-pointer rounded-lg text-xs font-bold ${
                        safePage === page
                          ? "bg-[#111827] text-white"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {page}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                  aria-label="Next page"
                  className="h-8 w-8 cursor-pointer rounded-lg border border-slate-200 bg-white text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ›
                </button>
              </div>
            </div>
          </section>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 bg-white/60 px-4 py-4 text-[11px] text-slate-400 sm:px-6 lg:px-8">
          <span>© 2026 Beautys.ma. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-slate-600">
              Storefront
            </Link>
            <Link href="/suivi-commande" className="hover:text-slate-600">
              Order Tracking
            </Link>
          </div>
        </footer>
      </div>

      {inspectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setInspectedOrder(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-details-title"
            className="w-full max-w-lg space-y-4 rounded-xl border border-slate-200 bg-white p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs text-slate-400">Order Details</p>
                <h2
                  id="order-details-title"
                  className="font-mono text-base font-bold text-slate-900"
                >
                  #{inspectedOrder.id.slice(0, 8).toUpperCase()}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectedOrder(null)}
                aria-label="Close order details"
                className="cursor-pointer rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-400">Customer</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {inspectedOrder.customer_name || "—"}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Phone</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {inspectedOrder.phone || "—"}
                </p>
              </div>
              <div>
                <p className="text-slate-400">City</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {inspectedOrder.city || "—"}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Total</p>
                <p className="mt-0.5 font-bold text-slate-900">
                  {Number(inspectedOrder.total_amount || 0).toFixed(2)} DH
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-slate-400">Address</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {inspectedOrder.address || "—"}
                </p>
              </div>
            </div>

            {(inspectedOrder.order_items?.length ?? 0) > 0 && (
              <ul className="space-y-2 border-t border-slate-100 pt-3 text-xs">
                {inspectedOrder.order_items?.map((item) => (
                  <li
                    key={item.id}
                    className="flex justify-between gap-3 text-slate-700"
                  >
                    <span>
                      {item.quantity} × {item.product_title}
                    </span>
                    <span className="shrink-0">
                      {(item.unit_price * item.quantity).toFixed(2)} DH
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="space-y-1.5 border-t border-slate-100 pt-3">
              <label
                htmlFor="order-status"
                className="block text-xs font-semibold text-slate-700"
              >
                Update Order Status
              </label>
              <select
                id="order-status"
                value={selectedStatus}
                disabled={updatingOrderId === inspectedOrder.id}
                onChange={(event) => {
                  const status = event.target.value;
                  if (
                    status === "pending" ||
                    status === "confirmed" ||
                    status === "shipped" ||
                    status === "delivered"
                  ) {
                    void handleStatusChange(inspectedOrder.id, status);
                  }
                }}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 disabled:opacity-50"
              >
                {!supportedStatusValues.includes(selectedStatus) && (
                  <option value={selectedStatus} disabled>
                    {inspectedOrder.status}
                  </option>
                )}
                <option value="pending">Pending</option>
                <option value="confirmed">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
              </select>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
