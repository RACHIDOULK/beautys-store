"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap, Marker, Polyline } from "leaflet";
import {
  resolveCityCoordinates,
  VISIBILITY_RADIUS_KM,
  type Coordinates,
} from "@/lib/order-tracking-geo";

interface OrderTrackingMapProps {
  city: string;
  status: string;
  orderId: string;
  courierLocation: (Coordinates & { updatedAt: string; distanceKm: number }) | null;
  destinationCoordinates: Coordinates | null;
  hasPreciseDestination: boolean;
}

const STEPS = [
  { key: "pending", label: "Reçue" },
  { key: "confirmed", label: "Préparée" },
  { key: "shipped", label: "En route" },
  { key: "delivered", label: "Livrée" },
];

function createPopup(title: string, description: string) {
  const content = document.createElement("div");
  const heading = document.createElement("strong");
  heading.textContent = title;
  content.append(heading, document.createElement("br"));
  content.append(document.createTextNode(description));
  return content;
}

export default function OrderTrackingMap({
  city,
  status,
  orderId,
  courierLocation,
  destinationCoordinates,
  hasPreciseDestination,
}: OrderTrackingMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const courierMarkerRef = useRef<Marker | null>(null);
  const routeLineRef = useRef<Polyline | null>(null);
  const courierLocationRef = useRef(courierLocation);
  const [mapError, setMapError] = useState("");

  const resolvedCity = resolveCityCoordinates(city || "");
  const destination = {
    ...(destinationCoordinates ?? resolvedCity),
    label: resolvedCity.label,
  };
  const showCourierLocation =
    status.toLowerCase() === "shipped" &&
    courierLocation !== null &&
    destinationCoordinates !== null;

  const normalizedStatus = status.toLowerCase();
  const foundStepIndex = STEPS.findIndex(
    (step) => step.key === normalizedStatus,
  );
  const currentStepIndex = foundStepIndex >= 0 ? foundStepIndex : 0;
  const waitingMessage =
    normalizedStatus !== "shipped"
      ? hasPreciseDestination
        ? "La position du livreur sera affichée lorsque votre commande sera expédiée."
        : "Le suivi précis nécessite le partage de la position GPS lors de la commande et sera disponible après expédition."
      : hasPreciseDestination
        ? `La carte de suivi en direct s'activera automatiquement dès que le livreur sera à moins de ${VISIBILITY_RADIUS_KM} km de votre adresse.`
        : "Le suivi précis nécessite le partage de la position GPS de votre adresse de livraison lors de la commande.";

  useEffect(() => {
    courierLocationRef.current = courierLocation;
  }, [courierLocation]);

  useEffect(() => {
    let active = true;
    let resizeTimeout: ReturnType<typeof setTimeout> | null = null;
    let resizeObserver: ResizeObserver | null = null;

    async function initializeMap() {
      const container = mapContainerRef.current;
      if (!container || !showCourierLocation) return;

      const { default: leaflet } = await import("leaflet");
      if (!active || !mapContainerRef.current) return;
      const currentLocation = courierLocationRef.current;
      if (!currentLocation) return;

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

      const courierIcon = leaflet.divIcon({
        className: "order-tracking-origin-marker",
        html: '<div style="width:16px;height:16px;border-radius:50%;background:#9D2E6B;border:2px solid #fff;box-shadow:0 1px 8px rgba(157,46,107,.45)"></div>',
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });
      const destinationIcon = leaflet.divIcon({
        className: "order-tracking-destination-marker",
        html: '<div style="width:14px;height:14px;border-radius:50%;background:#1F1F1F;border:2px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.35)"></div>',
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });

      courierMarkerRef.current = leaflet
        .marker([currentLocation.lat, currentLocation.lng], { icon: courierIcon })
        .addTo(map)
        .bindPopup(
          createPopup(
            "Position du livreur",
            `À environ ${currentLocation.distanceKm.toFixed(1)} km`,
          ),
        );
      leaflet
        .marker([destination.lat, destination.lng], {
          icon: destinationIcon,
        })
        .addTo(map)
        .bindPopup(
          createPopup(destination.label, "Destination de votre commande"),
        );

      routeLineRef.current = leaflet
        .polyline(
          [
            [currentLocation.lat, currentLocation.lng],
            [destination.lat, destination.lng],
          ],
          { color: "#9D2E6B", weight: 3, dashArray: "6, 6" },
        )
        .addTo(map);

      const bounds = routeLineRef.current.getBounds();
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 15 });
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
      courierMarkerRef.current = null;
      routeLineRef.current = null;
    };
  }, [
    destination.lat,
    destination.lng,
    destination.label,
    showCourierLocation,
  ]);

  useEffect(() => {
    if (
      !courierLocation ||
      !showCourierLocation ||
      !mapInstanceRef.current ||
      !courierMarkerRef.current ||
      !routeLineRef.current
    ) {
      return;
    }

    courierMarkerRef.current.setLatLng([
      courierLocation.lat,
      courierLocation.lng,
    ]);
    courierMarkerRef.current.bindPopup(
      createPopup(
        "Position du livreur",
        `À environ ${courierLocation.distanceKm.toFixed(1)} km`,
      ),
    );
    routeLineRef.current.setLatLngs([
      [courierLocation.lat, courierLocation.lng],
      [destination.lat, destination.lng],
    ]);
    mapInstanceRef.current.fitBounds(routeLineRef.current.getBounds(), {
      padding: [32, 32],
      maxZoom: 15,
      animate: false,
    });
  }, [
    courierLocation,
    destination.lat,
    destination.lng,
    showCourierLocation,
  ]);

  return (
    <div className="mt-5 space-y-4 border-t border-[#EAE6E1] pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#1F1F1F]">
            Carte interactive • Commande #{orderId.slice(0, 8)}
          </p>
          <p className="mt-0.5 text-xs text-[#6B655F]">
            Destination :{" "}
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

      {showCourierLocation ? (
        <div className="relative aspect-square w-full overflow-hidden border border-[#EAE6E1] bg-[#FAF8F6]">
          <div
            ref={mapContainerRef}
            className="z-10 h-full w-full"
            role="region"
            aria-label={`Position du livreur près de ${destination.label}`}
          />
        </div>
      ) : (
        <p
          role="status"
          className="border border-[#EAE6E1] bg-[#FAF8F6] p-4 text-sm text-[#6B655F]"
        >
          {waitingMessage}
        </p>
      )}
      {mapError && (
        <p role="alert" className="text-sm text-red-700">
          {mapError}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border border-[#EAE6E1] bg-[#FAF8F6] px-3.5 py-2.5 text-[11.5px]">
        <span className="text-[#2D2D2D]">
          Ville de livraison : <strong>{destination.label}</strong>
        </span>
        <span className="font-bold text-[#1F1F1F]">
          {showCourierLocation
            ? `Position actualisée à ${new Date(courierLocation.updatedAt).toLocaleTimeString("fr-MA", { hour: "2-digit", minute: "2-digit" })}`
            : "Suivi de position en attente"}
        </span>
      </div>
    </div>
  );
}
