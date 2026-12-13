"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminLiveDeliveryButton from "@/components/AdminLiveDeliveryButton";
import AdminPageShell from "@/components/AdminPageShell";
import { supabase } from "@/lib/supabase";

type AdminOrder = {
  id: string;
  status: string;
};

type OrdersApiResponse = {
  orders?: AdminOrder[];
  error?: string;
};

export default function AdminShipmentsPage() {
  const [orderIds, setOrderIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const router = useRouter();

  useEffect(() => {
    let active = true;

    const fetchShippedOrders = async () => {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (!session) {
          router.replace("/login");
          return;
        }

        const response = await fetch("/api/admin/orders", {
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: "no-store",
        });
        const result = (await response.json()) as OrdersApiResponse;

        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        if (response.status === 403) {
          router.replace("/");
          return;
        }
        if (!response.ok) {
          throw new Error(result.error ?? "تعذر تحميل بيانات الشحن.");
        }
        if (!Array.isArray(result.orders)) {
          throw new Error("استجابة غير صالحة من خادم الطلبات.");
        }

        if (active) {
          setOrderIds(
            result.orders
              .filter((order) => order.status.toLowerCase() === "shipped")
              .map((order) => order.id),
          );
        }
      } catch (error) {
        console.error("Could not load shipped admin orders:", error);
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : "تعذر تحميل بيانات الشحن.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchShippedOrders();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <AdminPageShell
      title="Shipments"
      subtitle="Suivi des expéditions et activation du GPS dans un rayon de 2 km."
      actionLabel="Voir Suivi Client"
      actionHref="/suivi-commande"
    >
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Diffusion de position (rayon de 2 km)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            La position est partagée uniquement pour les commandes expédiées.
            La carte client ne l’affiche que lorsque le livreur est à 2 km ou
            moins de la destination.
          </p>
        </div>
        {loading ? (
          <p className="text-xs text-slate-500">Chargement des expéditions...</p>
        ) : errorMessage ? (
          <p role="alert" className="text-xs text-red-700">
            {errorMessage}
          </p>
        ) : orderIds.length === 0 ? (
          <p className="text-xs text-slate-500">
            Aucune commande expédiée à suivre.
          </p>
        ) : (
          <AdminLiveDeliveryButton orderIds={orderIds} />
        )}
      </section>
    </AdminPageShell>
  );
}
