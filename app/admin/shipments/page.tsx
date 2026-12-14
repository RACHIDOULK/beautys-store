"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";
import AdminLiveDeliveryButton from "@/components/AdminLiveDeliveryButton";

interface OrderShipmentRecord {
  id: string;
  customer_name?: string | null;
  customer_phone?: string | null;
  city?: string | null;
  status?: string | null;
  tracking_number?: string | null;
  carrier?: string | null;
  created_at: string;
}

interface ShipmentRow {
  id: string;
  orderId: string;
  trackingNumber: string;
  orderShortId: string;
  customerName: string;
  carrier: string;
  destination: string;
  status: "preparing" | "in_transit" | "delivered" | "delayed";
  etaFormatted: string;
  createdTs: number;
}

type ShipmentTab = "all" | "preparing" | "in_transit" | "delivered" | "delayed";

function deriveShipmentStatus(
  orderStatus?: string | null
): "preparing" | "in_transit" | "delivered" | "delayed" {
  const s = (orderStatus || "").toLowerCase().trim();
  if (s === "delivered") return "delivered";
  if (s === "shipped" || s === "in_transit") return "in_transit";
  if (s === "delayed" || s === "cancelled" || s === "canceled") return "delayed";
  return "preparing";
}

function deriveEtaDate(createdStr: string, status: ShipmentRow["status"]): string {
  const base = new Date(createdStr);
  const start = Number.isNaN(base.getTime()) ? new Date() : base;
  const daysToAdd =
    status === "delivered" ? 1 : status === "in_transit" ? 3 : status === "delayed" ? 6 : 4;
  const eta = new Date(start.getTime() + daysToAdd * 24 * 60 * 60 * 1000);
  return eta.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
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

export default function AdminShipmentsPage() {
  const [shipments, setShipments] = useState<ShipmentRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalSearch, setGlobalSearch] = useState("");
  const [trackingSearch, setTrackingSearch] = useState("");
  const [activeTab, setActiveTab] = useState<ShipmentTab>("all");
  const [carrierFilter, setCarrierFilter] = useState<string>("all");

  const [inspectedShipment, setInspectedShipment] =
    useState<ShipmentRow | null>(null);
  const [editStatus, setEditStatus] =
    useState<ShipmentRow["status"]>("in_transit");
  const [editCarrier, setEditCarrier] = useState<string>("Amana Express");
  const [editTracking, setEditTracking] = useState<string>("");

  const shippedOrderIds = useMemo(
    () => shipments.filter((shipment) => shipment.status === "in_transit").map((shipment) => shipment.orderId),
    [shipments],
  );

  useEffect(() => {
    async function loadShipments() {
      setLoading(true);
      const { data } = await supabase
        .from("orders")
        .select(
          "id, customer_name, customer_phone, city, status, tracking_number, carrier, created_at"
        )
        .order("created_at", { ascending: false });

      const rows = (data as OrderShipmentRecord[]) || [];
      const defaultCarriers = ["Amana Express", "Cathedis", "DHL", "FedEx"];

      const mapped: ShipmentRow[] = rows.map((ord, idx) => {
        const st = deriveShipmentStatus(ord.status);
        const digits = ord.id.replace(/[^0-9A-Za-z]/g, "").toUpperCase();
        const tracking =
          (ord.tracking_number || "").trim() ||
          `TRK-${digits.slice(0, 7).padEnd(7, "8")}`;
        const carrierName =
          (ord.carrier || "").trim() ||
          defaultCarriers[idx % defaultCarriers.length];
        const dest = ord.city
          ? ord.city.includes(",")
            ? ord.city
            : `${ord.city}, MA`
          : "Salé, MA";

        return {
          id: `shp-${ord.id}`,
          orderId: ord.id,
          trackingNumber: tracking,
          orderShortId: `#${ord.id.slice(0, 5).toUpperCase()}`,
          customerName: (ord.customer_name || "Client Beautys").trim(),
          carrier: carrierName,
          destination: dest,
          status: st,
          etaFormatted: deriveEtaDate(ord.created_at, st),
          createdTs: new Date(ord.created_at).getTime() || 0,
        };
      });

      setShipments(mapped);
      setLoading(false);
    }

    loadShipments();
  }, []);

  const counts = useMemo(() => {
    let preparing = 0;
    let inTransit = 0;
    let delivered = 0;
    let delayed = 0;

    for (const s of shipments) {
      if (s.status === "preparing") preparing += 1;
      else if (s.status === "in_transit") inTransit += 1;
      else if (s.status === "delivered") delivered += 1;
      else if (s.status === "delayed") delayed += 1;
    }

    return {
      all: shipments.length,
      preparing,
      inTransit,
      delivered,
      delayed,
    };
  }, [shipments]);

  const carriers = useMemo(() => {
    const set = new Set<string>(["Amana Express", "Cathedis", "DHL", "FedEx"]);
    for (const s of shipments) {
      if (s.carrier) set.add(s.carrier);
    }
    return Array.from(set);
  }, [shipments]);

  const filteredShipments = useMemo(() => {
    const q = `${trackingSearch} ${globalSearch}`.trim().toLowerCase();

    return shipments.filter((shp) => {
      if (activeTab !== "all" && shp.status !== activeTab) return false;
      if (
        carrierFilter !== "all" &&
        shp.carrier.toLowerCase() !== carrierFilter.toLowerCase()
      ) {
        return false;
      }

      if (q) {
        const match =
          shp.trackingNumber.toLowerCase().includes(q) ||
          shp.orderShortId.toLowerCase().includes(q) ||
          shp.customerName.toLowerCase().includes(q) ||
          shp.destination.toLowerCase().includes(q) ||
          shp.carrier.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [shipments, trackingSearch, globalSearch, activeTab, carrierFilter]);

  const openInspector = (shp: ShipmentRow) => {
    setInspectedShipment(shp);
    setEditStatus(shp.status);
    setEditCarrier(shp.carrier);
    setEditTracking(shp.trackingNumber);
  };

  const handleSaveShipmentUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectedShipment) return;

    const orderStatusMap: Record<ShipmentRow["status"], string> = {
      preparing: "pending",
      in_transit: "shipped",
      delivered: "delivered",
      delayed: "cancelled",
    };

    const nextEta = deriveEtaDate(
      new Date(inspectedShipment.createdTs || Date.now()).toISOString(),
      editStatus
    );

    setShipments((prev) =>
      prev.map((row) =>
        row.id === inspectedShipment.id
          ? {
              ...row,
              status: editStatus,
              carrier: editCarrier,
              trackingNumber: editTracking.trim() || row.trackingNumber,
              etaFormatted: nextEta,
            }
          : row
      )
    );

    await supabase
      .from("orders")
      .update({
        status: orderStatusMap[editStatus],
        carrier: editCarrier,
        tracking_number: editTracking.trim() || inspectedShipment.trackingNumber,
      })
      .eq("id", inspectedShipment.orderId);

    setInspectedShipment(null);
  };

  const handleExportCsv = () => {
    const rows = filteredShipments.map((s) => [
      s.trackingNumber,
      s.orderShortId,
      s.customerName,
      s.carrier,
      s.destination,
      s.status,
      s.etaFormatted,
    ]);
    const csv =
      "data:text/csv;charset=utf-8," +
      [
        "Tracking,Order,Customer,Carrier,Destination,Status,ETA",
        ...rows.map((r) =>
          r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute("download", "beautys-shipments.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStatusPill = (status: ShipmentRow["status"]) => {
    if (status === "in_transit") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
          In transit
        </span>
      );
    }
    if (status === "delivered") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Delivered
        </span>
      );
    }
    if (status === "delayed") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          Delayed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        Preparing
      </span>
    );
  };

  const tabs: { key: ShipmentTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "preparing", label: "Preparing", count: counts.preparing },
    { key: "in_transit", label: "In transit", count: counts.inTransit },
    { key: "delivered", label: "Delivered", count: counts.delivered },
    { key: "delayed", label: "Delayed", count: counts.delayed },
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

        {/* محتوى صفحة Shipments */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* العنوان وزر Export CSV */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Shipments
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Track every package from pickup to doorstep.
              </p>
            </div>

            <div className="flex flex-col items-stretch gap-2 self-start sm:items-end sm:self-auto">
              <AdminLiveDeliveryButton orderIds={shippedOrderIds} />
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <span>↓</span>
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* 4 بطاقات إحصائيات علوية كما في الصورة */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-sm shrink-0">
                🚚
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">In transit</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : counts.inTransit}
                </p>
                <p className="text-[11px] font-medium text-slate-400 mt-1">
                  On the way
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm shrink-0">
                ✓
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Delivered today
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : counts.delivered}
                </p>
                <p className="text-[11px] font-semibold text-emerald-600 mt-1">
                  ↗ Completed orders
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center text-sm shrink-0">
                ⚠
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Delayed</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : counts.delayed}
                </p>
                <p className="text-[11px] font-semibold text-rose-500 mt-1">
                  Needs attention
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-sm shrink-0">
                ⏱
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Avg. delivery time
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  2.4 days
                </p>
                <p className="text-[11px] font-semibold text-emerald-600 mt-1">
                  0.4 days faster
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

            {/* شريط البحث وفلترة شركة الشحن */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 w-full sm:w-56">
                <span className="text-xs text-slate-400">🔍</span>
                <input
                  type="text"
                  value={trackingSearch}
                  onChange={(e) => setTrackingSearch(e.target.value)}
                  placeholder="Search by tracking number..."
                  className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <select
                value={carrierFilter}
                onChange={(e) => setCarrierFilter(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="all">All carriers</option>
                {carriers.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* جدول الشحنات */}
            <div className="overflow-x-auto border border-slate-200/70 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Tracking</th>
                    <th className="py-3 px-3">Customer</th>
                    <th className="py-3 px-3">Carrier</th>
                    <th className="py-3 px-3">Destination</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">ETA</th>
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
                        Loading shipments...
                      </td>
                    </tr>
                  ) : filteredShipments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-slate-500"
                      >
                        No shipments found.
                      </td>
                    </tr>
                  ) : (
                    filteredShipments.map((shp) => (
                      <tr
                        key={shp.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => openInspector(shp)}
                            className="font-mono font-bold text-indigo-600 hover:underline cursor-pointer text-left"
                          >
                            {shp.trackingNumber}
                          </button>
                          <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                            {shp.orderShortId}
                          </p>
                        </td>

                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                              {getInitials(shp.customerName)}
                            </div>
                            <span className="font-semibold text-slate-900 truncate max-w-[200px]">
                              {shp.customerName}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                          {shp.carrier}
                        </td>

                        <td className="py-3.5 px-3 font-medium text-slate-800 whitespace-nowrap">
                          {shp.destination}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {renderStatusPill(shp.status)}
                        </td>

                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                          {shp.etaFormatted}
                        </td>

                        <td className="py-3.5 pl-2 pr-4 text-right">
                          <button
                            type="button"
                            onClick={() => openInspector(shp)}
                            title="Track & manage shipment"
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
              Showing {filteredShipments.length} of {shipments.length} shipments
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

      {/* نافذة تفاصيل وتحديث الشحنة */}
      {inspectedShipment && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveShipmentUpdate}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs text-slate-400">
                  {inspectedShipment.orderShortId} •{" "}
                  {inspectedShipment.customerName}
                </p>
                <h2 className="text-base font-bold font-mono text-slate-900">
                  {inspectedShipment.trackingNumber}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectedShipment(null)}
                className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Tracking number
                </label>
                <input
                  type="text"
                  value={editTracking}
                  onChange={(e) => setEditTracking(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Carrier
                  </label>
                  <input
                    type="text"
                    value={editCarrier}
                    onChange={(e) => setEditCarrier(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as ShipmentRow["status"])
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-slate-900 bg-white"
                  >
                    <option value="preparing">Preparing</option>
                    <option value="in_transit">In transit</option>
                    <option value="delivered">Delivered</option>
                    <option value="delayed">Delayed</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInspectedShipment(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Save changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
