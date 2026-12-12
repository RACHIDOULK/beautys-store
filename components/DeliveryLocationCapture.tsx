"use client";

import { useState } from "react";
import type { Coordinates } from "@/lib/order-tracking-geo";

type DeliveryLocationCaptureProps = {
  city: string;
  address: string;
  coordinates: Coordinates | null;
  disabled?: boolean;
  onCoordinatesChange: (coordinates: Coordinates | null) => void;
};

export default function DeliveryLocationCapture({
  city,
  address,
  coordinates,
  disabled = false,
  onCoordinatesChange,
}: DeliveryLocationCaptureProps) {
  const [requesting, setRequesting] = useState(false);
  const [message, setMessage] = useState("");

  function captureLocation() {
    setMessage("");
    if (!navigator.geolocation) {
      setMessage("La géolocalisation n’est pas disponible sur cet appareil.");
      return;
    }

    setRequesting(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setRequesting(false);
        if (position.coords.accuracy > 1000) {
          onCoordinatesChange(null);
          setMessage(
            "La position est trop imprécise. Activez le GPS et réessayez.",
          );
          return;
        }

        onCoordinatesChange({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setMessage("Position GPS enregistrée pour l’adresse de livraison.");
      },
      (error) => {
        setRequesting(false);
        setMessage(
          error.code === error.PERMISSION_DENIED
            ? "Autorisez l’accès à votre position pour activer le suivi précis."
            : "Position indisponible. Vérifiez le GPS et réessayez.",
        );
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 },
    );
  }

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={captureLocation}
        disabled={disabled || requesting || !city.trim() || !address.trim()}
        className="rounded-lg border border-[#DCD6CE] bg-white px-3 py-2 text-xs font-semibold text-[#1F1F1F] transition hover:bg-[#FAF8F6] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {requesting
          ? "Localisation en cours..."
          : coordinates
            ? "Actualiser ma position GPS"
            : "Partager ma position GPS (facultatif)"}
      </button>
      <p
        role={message ? "status" : undefined}
        className="text-xs text-[#6B655F]"
      >
        {message ||
          "Capturez votre position à l’adresse de livraison. Le suivi en direct s’active à moins de 2 km."}
      </p>
    </div>
  );
}
