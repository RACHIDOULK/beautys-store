"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap } from "leaflet";

interface OrderTrackingMapProps {
  city: string;
  status: string;
  orderId: string;
}

const MOROCCO_CITIES: Record<
  string,
  { lat: number; lng: number; label: string }
> = {
  rabat: { lat: 34.020882, lng: -6.84165, label: "Rabat" },
  sale: { lat: 34.053106, lng: -6.798459, label: "Salé" },
  casablanca: { lat: 33.57311, lng: -7.589843, label: "Casablanca" },
  kenitra: { lat: 34.26101, lng: -6.5802, label: "Kénitra" },
  tanger: { lat: 35.759465, lng: -5.833954, label: "Tanger" },
  tetouan: { lat: 35.5889, lng: -5.3626, label: "Tétouan" },
  fes: { lat: 34.018125, lng: -5.007845, label: "Fès" },
  meknes: { lat: 33.89352, lng: -5.54727, label: "Meknès" },
  marrakech: { lat: 31.629472, lng: -7.981084, label: "Marrakech" },
  agadir: { lat: 30.427755, lng: -9.598107, label: "Agadir" },
  oujda: { lat: 34.681361, lng: -1.908587, label: "Oujda" },
  eljadida: { lat: 33.2316, lng: -8.5007, label: "El Jadida" },
  safi: { lat: 32.2994, lng: -9.2372, label: "Safi" },
  nador: { lat: 35.1681, lng: -2.9335, label: "Nador" },
};

const ORIGIN = {
  lat: 34.053106,
  lng: -6.798459,
  label: "Hub Beautys • Salé / Rabat",
};

const STEPS = [
  { key: "pending", label: "Reçue" },
  { key: "confirmed", label: "Préparée" },
  { key: "shipped", label: "En route" },
  { key: "delivered", label: "Livrée" },
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

export default function OrderTrackingMap({
  city,
  status,
  orderId,
}: OrderTrackingMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const [mapError, setMapError] = useState("");

  const normalizedCity = normalizeText(city || "");
  const matchedCity = Object.keys(MOROCCO_CITIES).find((key) =>
    normalizedCity.includes(key),
  );
  const destination = matchedCity
    ? MOROCCO_CITIES[matchedCity]
    : { lat: 33.57311, lng: -7.589843, label: city || "Maroc" };

  const normalizedStatus = status.toLowerCase();
  const foundStepIndex = STEPS.findIndex(
    (step) => step.key === normalizedStatus,
  );
  const currentStepIndex = foundStepIndex >= 0 ? foundStepIndex : 0;

  useEffect(() => {
    let active = true;
    let resizeTimeout: ReturnType<typeof setTimeout> | null = null;
    let resizeObserver: ResizeObserver | null = null;

    async function initializeMap() {
      const container = mapContainerRef.current;
      if (!container) return;

      const { default: leaflet } = await import("leaflet");
      if (!active || !mapContainerRef.current) return;

      mapInstanceRef.current?.remove();
      const map = leaflet.map(container, { scrollWheelZoom: false });
      mapInstanceRef.current = map;
      leaflet
        .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          maxZoom: 18,
        })
        .addTo(map);

      const originIcon = leaflet.divIcon({
        className: "order-tracking-origin-marker",
        html: '<div style="width:14px;height:14px;border-radius:50%;background:#1F1F1F;border:2px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.35)"></div>',
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });
      const destinationIcon = leaflet.divIcon({
        className: "order-tracking-destination-marker",
        html: '<div style="width:16px;height:16px;border-radius:50%;background:#9D2E6B;border:2px solid #fff;box-shadow:0 1px 8px rgba(157,46,107,.45)"></div>',
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });

      function createPopup(title: string, description: string) {
        const content = document.createElement("div");
        const heading = document.createElement("strong");
        heading.textContent = title;
        content.append(heading, document.createElement("br"));
        content.append(document.createTextNode(description));
        return content;
      }

      leaflet
        .marker([ORIGIN.lat, ORIGIN.lng], { icon: originIcon })
        .addTo(map)
        .bindPopup(createPopup(ORIGIN.label, "Point d'expédition"));
      leaflet
        .marker([destination.lat, destination.lng], {
          icon: destinationIcon,
        })
        .addTo(map)
        .bindPopup(
          createPopup(destination.label, "Destination de votre commande"),
        );

      const route = leaflet
        .polyline(
          [
            [ORIGIN.lat, ORIGIN.lng],
            [destination.lat, destination.lng],
          ],
          { color: "#9D2E6B", weight: 3, dashArray: "6, 6" },
        )
        .addTo(map);

      const bounds = route.getBounds();
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 13 });
      resizeTimeout = setTimeout(() => {
        if (active && mapInstanceRef.current === map) {
          map.invalidateSize();
        }
      }, 120);

      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(() => {
          if (active && mapInstanceRef.current === map) {
            map.invalidateSize();
          }
        });
        resizeObserver.observe(container);
      }

      setMapError("");
    }

    void initializeMap().catch((error: unknown) => {
      console.error("Could not initialize the order tracking map:", error);
      if (active) {
        setMapError("Impossible de charger la carte pour le moment.");
      }
    });

    return () => {
      active = false;
      if (resizeTimeout !== null) {
        clearTimeout(resizeTimeout);
      }
      resizeObserver?.disconnect();
      mapInstanceRef.current?.remove();
      mapInstanceRef.current = null;
    };
  }, [destination.lat, destination.lng, destination.label]);

  return (
    <div className="mt-5 space-y-4 border-t border-[#EAE6E1] pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#1F1F1F]">
            Carte interactive • Commande #{orderId.slice(0, 8)}
          </p>
          <p className="mt-0.5 text-xs text-[#6B655F]">
            Départ :{" "}
            <span className="font-semibold text-[#1F1F1F]">{ORIGIN.label}</span>{" "}
            → Destination :{" "}
            <span className="font-semibold text-[#9D2E6B]">
              {destination.label}
            </span>
          </p>
        </div>
        <span className="bg-[#F8DCE3] px-2.5 py-1 text-[11px] font-bold text-[#1F1F1F]">
          Paiement à la livraison
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {STEPS.map((step, index) => {
          const active = index <= currentStepIndex;
          return (
            <div key={step.key} className="space-y-1.5">
              <div
                className={`h-1.5 w-full ${
                  active ? "bg-[#1F1F1F]" : "bg-[#EAE6E1]"
                }`}
              />
              <p
                className={`text-[11px] font-semibold ${
                  active ? "text-[#1F1F1F]" : "text-[#8C857E]"
                }`}
              >
                {step.label}
              </p>
            </div>
          );
        })}
      </div>

      <div className="relative aspect-square w-full overflow-hidden border border-[#EAE6E1] bg-[#FAF8F6]">
        <div
          ref={mapContainerRef}
          className="z-10 h-full w-full"
          role="region"
          aria-label={`Carte de livraison vers ${destination.label}`}
        />
      </div>
      {mapError && (
        <p role="alert" className="text-sm text-red-700">
          {mapError}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border border-[#EAE6E1] bg-[#FAF8F6] px-3.5 py-2.5 text-[11.5px]">
        <span className="text-[#2D2D2D]">
          Ville de livraison : <strong>{destination.label}</strong>
        </span>
        <span className="font-bold text-[#1F1F1F]">Délai estimé : 24h – 48h</span>
      </div>
    </div>
  );
}
