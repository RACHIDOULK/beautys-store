"use client";

import Link from "next/link";
import {
  ArrowRight,
  ChartColumnIncreasing,
  Package,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import AdminLiveDeliveryButton from "@/components/AdminLiveDeliveryButton";

type AdminOrder = {
  id: string;
  created_at: string;
  total_amount: number;
  status: string;
  customer_name: string | null;
  phone: string | null;
  city: string | null;
};

type AdminProduct = {
  id: number;
  brand: string;
  name: string;
  price: number;
  category: string | null;
};

type AdminTab = "overview" | "bestsellers" | "products" | "add";
type Period = "7d" | "30d" | "3m";

type AdminOverviewProps = {
  adminEmail: string;
  orders: AdminOrder[];
  ordersError: string;
  products: AdminProduct[];
  now: number;
  onNavigate: (tab: AdminTab) => void;
};

const periodDays: Record<Period, number> = {
  "7d": 7,
  "30d": 30,
  "3m": 90,
};

const statusLabels: Record<string, string> = {
  delivered: "Livrée",
  shipped: "En route",
  confirmed: "Confirmée",
  pending: "En attente",
  cancelled: "Annulée",
};

const currency = new Intl.NumberFormat("fr-MA", {
  maximumFractionDigits: 0,
});

export default function AdminOverview({
  adminEmail,
  orders,
  ordersError,
  products,
  now,
  onNavigate,
}: AdminOverviewProps) {
  const [period, setPeriod] = useState<Period>("7d");

  const periodOrders = useMemo(() => {
    const cutoff = now - periodDays[period] * 24 * 60 * 60 * 1000;
    return orders.filter((order) => {
      const createdAt = Date.parse(order.created_at);
      return Number.isFinite(createdAt) && createdAt >= cutoff;
    });
  }, [now, orders, period]);

  const revenueOrders = periodOrders.filter(
    (order) => order.status.toLowerCase() !== "cancelled",
  );
  const totalRevenue = revenueOrders.reduce(
    (sum, order) => sum + Number(order.total_amount || 0),
    0,
  );
  const averageOrderValue = revenueOrders.length
    ? Math.round(totalRevenue / revenueOrders.length)
    : 0;
  const shippedOrders = orders.filter(
    (order) => order.status.toLowerCase() === "shipped",
  );

  const weeklyRevenue = useMemo(() => {
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    return Array.from({ length: 7 }, (_, index) => {
      const day = new Date(today);
      day.setDate(today.getDate() - (6 - index));
      const nextDay = new Date(day);
      nextDay.setDate(day.getDate() + 1);
      const revenue = orders.reduce((sum, order) => {
        const createdAt = Date.parse(order.created_at);
        if (
          order.status.toLowerCase() === "cancelled" ||
          !Number.isFinite(createdAt) ||
          createdAt < day.getTime() ||
          createdAt >= nextDay.getTime()
        ) {
          return sum;
        }
        return sum + Number(order.total_amount || 0);
      }, 0);
      return {
        day,
        revenue,
        label: new Intl.DateTimeFormat("fr-MA", { weekday: "short" })
          .format(day)
          .replace(".", ""),
      };
    });
  }, [now, orders]);
  const maxWeeklyRevenue = Math.max(
    1,
    ...weeklyRevenue.map((item) => item.revenue),
  );

  return (
    <div className="flex min-h-screen w-full bg-[#F6F7FB] text-[#111827]">
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-[#0B0F19] p-4 text-slate-300 lg:flex">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2 py-1">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#9D2E6B] text-sm font-bold text-white">
              B
            </div>
            <div>
              <p className="text-sm font-bold tracking-wide text-white">
                BEAUTYS.MA
              </p>
              <p className="text-[11px] text-slate-400">Admin Studio</p>
            </div>
          </div>
          <nav className="space-y-1 text-xs" aria-label="Administration">
            <button
              type="button"
              onClick={() => onNavigate("overview")}
              className="w-full rounded-lg bg-[#1E2436] px-3 py-2 text-left font-medium text-white"
            >
              Tableau de bord
            </button>
            <Link
              href="/admin/orders"
              className="block rounded-lg px-3 py-2 font-medium text-slate-400 transition-colors hover:bg-slate-900 hover:text-white"
            >
              Commandes (COD)
            </Link>
            <button
              type="button"
              onClick={() => onNavigate("products")}
              className="w-full rounded-lg px-3 py-2 text-left font-medium text-slate-400 transition-colors hover:bg-slate-900 hover:text-white"
            >
              Produits &amp; soins
            </button>
            <Link
              href="/suivi-commande"
              className="block rounded-lg px-3 py-2 font-medium text-slate-400 transition-colors hover:bg-slate-900 hover:text-white"
            >
              Page de suivi client
            </Link>
          </nav>
        </div>
        <div className="space-y-1 border-t border-slate-800 px-2 pt-4">
          <p className="text-xs font-bold text-white">Beautys.ma Store</p>
          <p className="text-[11px] text-slate-400">Salé / Rabat · Maroc</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              Bonjour, bienvenue sur Beautys.ma
            </h1>
            <p className="mt-1 text-xs text-slate-500">{adminEmail}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-lg border border-pink-100 bg-pink-50 px-3 py-1.5 text-xs font-semibold text-[#9D2E6B]">
              Paiement à la livraison
            </span>
            <Link
              href="/suivi-commande"
              className="rounded-lg bg-[#111827] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
            >
              Tester le suivi client
            </Link>
          </div>
        </header>

        <main className="space-y-6 p-4 sm:p-6 lg:p-8">
          {ordersError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {ordersError}
            </p>
          )}

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Aperçu des ventes et livraisons
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Statistiques calculées depuis les commandes enregistrées.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {(["7d", "30d", "3m"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPeriod(value)}
                  aria-pressed={period === value}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    period === value
                      ? "border-[#111827] bg-[#111827] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {value === "7d"
                    ? "7 jours"
                    : value === "30d"
                      ? "30 jours"
                      : "3 mois"}
                </button>
              ))}
            </div>
          </div>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Chiffre d'affaires"
              value={`${currency.format(totalRevenue)} DH`}
              detail={`Période : ${period === "7d" ? "7 jours" : period === "30d" ? "30 jours" : "3 mois"}`}
              icon={<ChartColumnIncreasing className="h-5 w-5" />}
            />
            <MetricCard
              label="Commandes"
              value={String(periodOrders.length)}
              detail="Sur la période sélectionnée"
              icon={<ShoppingBag className="h-5 w-5" />}
            />
            <MetricCard
              label="En route"
              value={String(shippedOrders.length)}
              detail="Carte visible à 2 km ou moins"
              icon={<Truck className="h-5 w-5" />}
            />
            <MetricCard
              label="Panier moyen"
              value={`${currency.format(averageOrderValue)} DH`}
              detail="Hors commandes annulées"
              icon={<Package className="h-5 w-5" />}
            />
          </section>

          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Contrôle de livraison et confidentialité (zone 2 km)
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                La position est envoyée uniquement pour les commandes expédiées
                et n’est affichée au client que dans la limite prévue.
              </p>
            </div>
            <AdminLiveDeliveryButton orderIds={shippedOrders.map((order) => order.id)} />
          </section>

          <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 xl:col-span-8">
              <div className="mb-6">
                <h2 className="text-base font-bold text-slate-900">
                  Chiffre d’affaires sur 7 jours
                </h2>
                <p className="text-xs text-slate-500">
                  Montants des commandes non annulées (DH)
                </p>
              </div>
              <div className="grid h-52 grid-cols-7 items-end gap-3 border-b border-slate-100 pb-3 pt-4">
                {weeklyRevenue.map((item) => {
                  const height = Math.round(
                    (item.revenue / maxWeeklyRevenue) * 100,
                  );
                  return (
                    <div
                      key={item.day.toISOString()}
                      className="flex h-full flex-col items-center justify-end gap-2"
                    >
                      <span className="text-[10px] font-semibold text-slate-500">
                        {item.revenue ? currency.format(item.revenue) : "—"}
                      </span>
                      <div className="flex h-36 w-full max-w-[34px] items-end overflow-hidden rounded-t-md bg-slate-100">
                        <div
                          style={{ height: `${height}%` }}
                          className="w-full rounded-t-md bg-[#4F46E5] transition-all"
                        />
                      </div>
                      <span className="text-xs font-medium capitalize text-slate-600">
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-4">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-base font-bold text-slate-900">
                  Catalogue produits
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate("products")}
                  className="cursor-pointer text-xs font-semibold text-indigo-600 hover:underline"
                >
                  Gérer
                </button>
              </div>
              <div className="space-y-3">
                {products.slice(0, 5).map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 p-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {product.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {product.brand} · {product.category ?? "Sans catégorie"}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-slate-900">
                      {currency.format(product.price)} DH
                    </span>
                  </div>
                ))}
                {products.length === 0 && (
                  <p className="py-4 text-center text-xs text-slate-500">
                    Aucun produit à afficher.
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900">
                Commandes récentes
              </h2>
              <Link
                href="/admin/orders"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
              >
                Toutes les commandes
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {orders.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                Aucune commande enregistrée.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400">
                      <th className="py-2.5 pr-3 font-semibold">Order ID</th>
                      <th className="px-3 py-2.5 font-semibold">Client</th>
                      <th className="px-3 py-2.5 font-semibold">Ville</th>
                      <th className="px-3 py-2.5 font-semibold">Total</th>
                      <th className="py-2.5 pl-3 font-semibold">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.slice(0, 6).map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-3 font-mono font-semibold text-slate-800">
                          #{order.id.slice(0, 8).toUpperCase()}
                        </td>
                        <td className="px-3 py-3 font-medium text-slate-900">
                          {order.customer_name || "—"}
                        </td>
                        <td className="px-3 py-3 text-slate-600">
                          {order.city || "—"}
                        </td>
                        <td className="px-3 py-3 font-bold text-slate-900">
                          {currency.format(Number(order.total_amount || 0))} DH
                        </td>
                        <td className="py-3 pl-3">
                          <span className="inline-block rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                            {statusLabels[order.status.toLowerCase()] ??
                              order.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <span className="text-indigo-600">{icon}</span>
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-2 text-[11px] text-slate-500">{detail}</p>
    </div>
  );
}
