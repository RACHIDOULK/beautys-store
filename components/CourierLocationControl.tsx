"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type CourierLocationControlProps = {
  orderId: string;
};

type LocationResponse = {
  error?: string;
};

export default function CourierLocationControl({
  orderId,
}: CourierLocationControlProps) {
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState("");
  const tokenRef = useRef<string | null>(null);
  const sharingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingRequestRef = useRef<Promise<void> | null>(null);

  async function sendCoordinates(latitude: number, longitude: number) {
    const token = tokenRef.current;
    if (!token || !sharingRef.current || pendingRequestRef.current) return;

    const request = (async () => {
      const response = await fetch("/api/admin/orders/location", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId,
          courierLat: latitude,
          courierLng: longitude,
        }),
      });
      const result = (await response.json()) as LocationResponse;
      if (!response.ok) {
        throw new Error(result.error ?? "Impossible d’actualiser la position.");
      }
      setMessage("Position du livreur actualisée.");
    })();

    pendingRequestRef.current = request;
    try {
      await request;
    } catch (error) {
      console.error("Could not update the courier location:", error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Impossible d’actualiser la position.",
      );
    } finally {
      if (pendingRequestRef.current === request) {
        pendingRequestRef.current = null;
      }
    }
  }

  function requestPosition() {
    if (!navigator.geolocation) {
      setMessage("La géolocalisation n’est pas disponible sur cet appareil.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        void sendCoordinates(
          position.coords.latitude,
          position.coords.longitude,
        );
      },
      (error) => {
        setMessage(
          error.code === error.PERMISSION_DENIED
            ? "Autorisez l’accès à la position pour activer le suivi."
            : "Position indisponible. Vérifiez le GPS et réessayez.",
        );
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
    );
  }

  async function startSharing() {
    setMessage("");
    if (!navigator.geolocation) {
      setMessage("La géolocalisation n’est pas disponible sur cet appareil.");
      return;
    }

    try {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();
      if (error) throw error;
      if (!session?.access_token) {
        setMessage("Votre session a expiré. Connectez-vous à nouveau.");
        return;
      }

      tokenRef.current = session.access_token;
      sharingRef.current = true;
      setSharing(true);
      requestPosition();
      timerRef.current = setInterval(requestPosition, 30_000);
    } catch (error) {
      console.error("Could not start courier location sharing:", error);
      setMessage("Impossible d’activer le partage de position.");
    }
  }

  async function stopSharing() {
    sharingRef.current = false;
    setSharing(false);
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const token = tokenRef.current;
    tokenRef.current = null;
    if (!token) return;

    if (pendingRequestRef.current) {
      await pendingRequestRef.current;
    }

    try {
      const response = await fetch("/api/admin/orders/location", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId,
          courierLat: null,
          courierLng: null,
        }),
      });
      const result = (await response.json()) as LocationResponse;
      if (!response.ok) {
        throw new Error(result.error ?? "Impossible d’arrêter le partage.");
      }
      setMessage("Partage de position arrêté.");
    } catch (error) {
      console.error("Could not stop courier location sharing:", error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Impossible d’arrêter le partage.",
      );
    }
  }

  useEffect(
    () => () => {
      sharingRef.current = false;
      if (timerRef.current !== null) {
        clearInterval(timerRef.current);
      }
    },
    [],
  );

  return (
    <div className="mt-2 space-y-1">
      <button
        type="button"
        onClick={() => void (sharing ? stopSharing() : startSharing())}
        className="rounded border border-gray-300 px-2 py-1 text-xs font-semibold text-gray-800 hover:bg-gray-100"
      >
        {sharing ? "Arrêter le partage" : "Partager ma position"}
      </button>
      {message && (
        <p role="status" className="max-w-48 text-xs text-gray-600">
          {message}
        </p>
      )}
    </div>
  );
}
