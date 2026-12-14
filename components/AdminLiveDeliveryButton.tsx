"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type AdminLiveDeliveryButtonProps = {
  orderIds: string[];
};

type LocationResponse = {
  error?: string;
  updatedCount?: number;
};

const LOCATION_UPDATE_INTERVAL_MS = 8_000;

export default function AdminLiveDeliveryButton({
  orderIds,
}: AdminLiveDeliveryButtonProps) {
  const [isSharing, setIsSharing] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [statusText, setStatusText] = useState("");
  const watchIdRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const orderIdsRef = useRef(orderIds);
  const tokenRef = useRef<string | null>(null);
  const sharingRef = useRef(false);
  const latestPositionRef = useRef<GeolocationPosition | null>(null);
  const lastPushRef = useRef(0);
  const pendingRequestRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    orderIdsRef.current = orderIds;
  }, [orderIds]);

  function stopWatching() {
    sharingRef.current = false;
    setIsSharing(false);
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    tokenRef.current = null;
  }

  async function pushLocation(position: GeolocationPosition) {
    const token = tokenRef.current;
    const currentOrderIds = orderIdsRef.current;
    if (
      !token ||
      !sharingRef.current ||
      pendingRequestRef.current ||
      Date.now() - lastPushRef.current < LOCATION_UPDATE_INTERVAL_MS
    ) {
      return;
    }
    if (currentOrderIds.length === 0) {
      stopWatching();
      setStatusText("Aucune commande expédiée à suivre.");
      return;
    }

    lastPushRef.current = Date.now();
    const request = (async () => {
      const response = await fetch("/api/admin/orders/location", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderIds: currentOrderIds,
          courierLat: position.coords.latitude,
          courierLng: position.coords.longitude,
        }),
      });
      const result = (await response.json()) as LocationResponse;
      if (!response.ok) {
        throw new Error(
          result.error ?? "Impossible d’actualiser la position du livreur.",
        );
      }
      if (sharingRef.current) {
        setStatusText(
          `Position partagée avec ${result.updatedCount ?? 0} commande(s) expédiée(s). Affichage à moins de 2 km.`,
        );
      }
    })();

    pendingRequestRef.current = request;
    try {
      await request;
    } catch (error) {
      console.error("Could not update live delivery locations:", error);
      if (sharingRef.current) {
        setStatusText(
          error instanceof Error
            ? error.message
            : "Impossible d’actualiser la position du livreur.",
        );
      }
    } finally {
      if (pendingRequestRef.current === request) {
        pendingRequestRef.current = null;
      }
    }
  }

  async function startSharing() {
    if (isStarting || sharingRef.current) return;
    setStatusText("");
    if (orderIdsRef.current.length === 0) {
      setStatusText("Aucune commande expédiée à suivre.");
      return;
    }
    if (!navigator.geolocation) {
      setStatusText("La géolocalisation n’est pas disponible sur cet appareil.");
      return;
    }

    setIsStarting(true);
    try {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();
      if (error) throw error;
      if (!session?.access_token) {
        setStatusText("Votre session a expiré. Connectez-vous à nouveau.");
        return;
      }

      setIsStarting(false);
      tokenRef.current = session.access_token;
      sharingRef.current = true;
      latestPositionRef.current = null;
      lastPushRef.current = 0;
      setIsSharing(true);
      setStatusText("Recherche de votre position GPS...");

      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          latestPositionRef.current = position;
          void pushLocation(position);
        },
        (error) => {
          console.error("Could not read the courier's geolocation:", error);
          stopWatching();
          setStatusText(`تعذر الوصول للموقع: ${error.message}`);
        },
        { enableHighAccuracy: true, maximumAge: 5_000, timeout: 15_000 },
      );
      intervalRef.current = setInterval(() => {
        if (latestPositionRef.current) {
          void pushLocation(latestPositionRef.current);
        }
      }, LOCATION_UPDATE_INTERVAL_MS);
    } catch (error) {
      console.error("Could not start live delivery sharing:", error);
      stopWatching();
      setStatusText("Impossible d’activer le partage de position.");
    } finally {
      setIsStarting(false);
    }
  }

  async function stopSharing() {
    stopWatching();
    if (pendingRequestRef.current) {
      await pendingRequestRef.current;
    }
    setStatusText(
      "Partage arrêté. La dernière position cessera d’être visible automatiquement après 90 secondes.",
    );
  }

  async function stopSharingAndClearLocation() {
    const token = tokenRef.current;
    stopWatching();
    if (pendingRequestRef.current) {
      await pendingRequestRef.current;
    }

    if (!token || orderIdsRef.current.length === 0) {
      setStatusText("تم إيقاف المشاركة. لم تكن هناك إحداثيات محفوظة.");
      return;
    }

    try {
      const response = await fetch("/api/admin/orders/location", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderIds: orderIdsRef.current,
          courierLat: null,
          courierLng: null,
        }),
      });
      const result = (await response.json()) as LocationResponse;
      if (!response.ok) {
        throw new Error(
          result.error ?? "تعذر مسح إحداثيات الموقع.",
        );
      }
      setStatusText("تم إيقاف مشاركة الموقع ومسح الإحداثيات.");
    } catch (error) {
      console.error("Could not clear live delivery locations:", error);
      setStatusText(
        error instanceof Error
          ? error.message
          : "تعذر مسح إحداثيات الموقع.",
      );
    }
  }

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
      }
      sharingRef.current = false;
    };
  }, []);

  return (
    <div className="mb-6 space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-4">
      <button
        type="button"
        onClick={() => void (isSharing ? stopSharing() : startSharing())}
        disabled={!isSharing && (isStarting || orderIds.length === 0)}
        className={`rounded px-4 py-2 text-sm font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          isSharing
            ? "bg-red-700 hover:bg-red-800"
            : "bg-gray-900 hover:bg-gray-700"
        }`}
      >
        {isSharing
          ? "إيقاف مشاركة موقعي للتوصيل"
          : isStarting
            ? "جاري تفعيل مشاركة الموقع..."
            : "تفعيل مشاركة موقعي للتوصيل"}
      </button>
      {isSharing && (
        <button
          type="button"
          onClick={() => void stopSharingAndClearLocation()}
          className="mr-2 rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-100"
        >
          إيقاف ومسح الإحداثيات
        </button>
      )}
      {statusText && (
        <p role="status" className="text-xs text-gray-700">
          {statusText}
        </p>
      )}
    </div>
  );
}
