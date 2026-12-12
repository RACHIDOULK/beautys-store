"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import OrderTrackingMap from "@/components/OrderTrackingMap";
import type { Coordinates } from "@/lib/order-tracking-geo";

type TrackedOrder = {
  id: string;
  status: string;
  customer_name: string | null;
  city: string | null;
  total_amount: number | null;
  created_at: string | null;
  courierLocation: (Coordinates & {
    updatedAt: string;
    distanceKm: number;
  }) | null;
  destinationCoordinates: Coordinates | null;
  hasPreciseDestination: boolean;
};

type TrackingResponse = {
  orders?: TrackedOrder[];
  error?: string;
};

type TrackingInput = {
  phone: string;
  orderId: string;
};

async function fetchTrackedOrders(
  input: TrackingInput,
  signal?: AbortSignal,
): Promise<TrackedOrder[]> {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }

  const response = await fetch("/api/orders/track", {
    method: "POST",
    headers,
    cache: "no-store",
    signal,
    body: JSON.stringify(input),
  });
  const result = (await response.json()) as TrackingResponse;
  if (!response.ok) {
    throw new Error(result.error ?? "Impossible de retrouver cette commande.");
  }
  if (!Array.isArray(result.orders)) {
    throw new Error("Réponse invalide du service de suivi.");
  }
  return result.orders;
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending: {
    label: "En attente de confirmation",
    color: "border-amber-200 bg-amber-50 text-amber-800",
  },
  confirmed: {
    label: "Confirmée • En préparation",
    color: "border-blue-200 bg-blue-50 text-blue-800",
  },
  shipped: {
    label: "Expédiée • En cours de livraison",
    color: "border-purple-200 bg-purple-50 text-purple-800",
  },
  delivered: {
    label: "Livrée",
    color: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  cancelled: {
    label: "Annulée",
    color: "border-red-200 bg-red-50 text-red-800",
  },
};

export default function SuiviCommandePage() {
  const [phone, setPhone] = useState("");
  const [orderIdInput, setOrderIdInput] = useState("");
  const [orders, setOrders] = useState<TrackedOrder[] | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [trackingInput, setTrackingInput] = useState<TrackingInput | null>(null);

  async function handleTrack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOrders(null);
    setTrackingInput(null);
    setMessage("");
    setLoading(true);

    try {
      const input = {
        phone: phone.replace(/\s+/g, "").trim(),
        orderId: orderIdInput.trim().replace(/^#/, "").toLowerCase(),
      };
      setOrders(await fetchTrackedOrders(input));
      setTrackingInput(input);
    } catch (error) {
      console.error("Could not track the order:", error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Le suivi est momentanément indisponible. Veuillez réessayer.",
      );
    } finally {
      setLoading(false);
    }
  }

  const hasShippedOrder = orders?.some((order) => order.status === "shipped") ?? false;

  useEffect(() => {
    if (!trackingInput || !hasShippedOrder) return;

    let active = true;
    let inFlight = false;
    const controller = new AbortController();
    const refreshTracking = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const refreshedOrders = await fetchTrackedOrders(
          trackingInput,
          controller.signal,
        );
        if (active) {
          setOrders(refreshedOrders);
          setMessage("");
        }
      } catch (error) {
        if (active && !(error instanceof DOMException && error.name === "AbortError")) {
          console.error("Could not refresh live order tracking:", error);
          setOrders((currentOrders) =>
            currentOrders?.map((order) => ({
              ...order,
              courierLocation: null,
            })) ?? null,
          );
          setMessage("Le suivi en direct est momentanément indisponible.");
        }
      } finally {
        inFlight = false;
      }
    };

    const interval = setInterval(() => {
      void refreshTracking();
    }, 15_000);
    return () => {
      active = false;
      controller.abort();
      clearInterval(interval);
    };
  }, [hasShippedOrder, trackingInput]);

  return (
    <div className="w-full space-y-8 px-4 py-10 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-[#1F1F1F] sm:text-3xl">
            Suivre ma commande
          </h1>
          <p className="mt-2 text-sm text-[#6B655F]">
            Saisissez le téléphone utilisé lors de l’achat et l’Order ID complet
            ou ses 8 premiers caractères. La version courte nécessite une
            connexion.
          </p>
        </div>

        <form
          onSubmit={handleTrack}
          className="space-y-4 rounded-2xl border border-[#EAE6E1] bg-[#FAF8F6] p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tracking-phone"
                className="mb-1.5 block text-xs font-semibold text-[#1F1F1F]"
              >
                Numéro de téléphone
              </label>
              <input
                id="tracking-phone"
                type="tel"
                required
                maxLength={40}
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Ex. : 06 12 34 56 78"
                className="h-11 w-full rounded-xl border border-[#DCD6CE] bg-white px-4 text-sm text-[#1F1F1F] focus:border-[#1F1F1F] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="tracking-order-id"
                className="mb-1.5 block text-xs font-bold text-[#1F1F1F]"
              >
                Order ID
              </label>
              <input
                id="tracking-order-id"
                type="text"
                required
                maxLength={40}
                autoComplete="off"
                value={orderIdInput}
                onChange={(event) => setOrderIdInput(event.target.value)}
                placeholder="Ex: #9169B852 ou ID complet"
                className="h-11 w-full border border-[#DCD6CE] bg-white px-4 font-mono text-sm text-[#1F1F1F] focus:border-[#1F1F1F] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full cursor-pointer rounded-full bg-[#1F1F1F] text-sm font-semibold text-white transition-colors hover:bg-[#333333] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Recherche en cours..." : "Suivre ma commande sur la carte"}
          </button>
        </form>

        {message && (
          <p
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-800"
          >
            {message}
          </p>
        )}
      </div>

      {orders !== null && (
        <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:px-6 lg:px-8">
          {orders.length === 0 ? (
            <p className="mx-auto max-w-3xl rounded-xl border border-[#EAE6E1] bg-white p-6 text-center text-sm text-[#6B655F]">
              Aucune commande correspondante trouvée. Vérifiez que le numéro de
              téléphone et l&apos;Order ID correspondent bien à la même
              commande.
            </p>
          ) : (
            orders.map((order) => {
              const status = STATUS_LABELS[order.status] ?? {
                label: order.status,
                color: "border-gray-200 bg-gray-50 text-gray-800",
              };
              return (
                <div
                  key={order.id}
                  className="w-full border border-[#EAE6E1] bg-white p-5 sm:p-6"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs text-[#8C857E]">
                        Order ID :{" "}
                        <span className="font-mono font-semibold text-[#1F1F1F]">
                          {order.id}
                        </span>
                        {order.created_at
                          ? ` • ${new Date(order.created_at).toLocaleDateString("fr-MA")}`
                          : ""}
                        {order.city ? ` • ${order.city}` : ""}
                      </p>
                      {order.customer_name && (
                        <p className="mt-1 text-sm font-bold text-[#1F1F1F]">
                          {order.customer_name}
                          {typeof order.total_amount === "number"
                            ? ` — ${order.total_amount} DH`
                            : ""}
                        </p>
                      )}
                    </div>
                    <span
                      className={`inline-flex self-start rounded-full border px-3 py-1.5 text-xs font-semibold sm:self-center ${status.color}`}
                    >
                      {status.label}
                    </span>
                  </div>
                  <OrderTrackingMap
                    city={order.city || ""}
                    status={order.status}
                    orderId={order.id}
                    courierLocation={order.courierLocation}
                    destinationCoordinates={order.destinationCoordinates}
                    hasPreciseDestination={order.hasPreciseDestination}
                  />
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
