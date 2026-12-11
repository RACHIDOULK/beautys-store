"use client";

interface OrderTrackingMapProps {
  city: string;
  status: string;
  orderId: string;
}

const CITY_COORDS: Record<string, { x: number; y: number; label: string }> = {
  rabat: { x: 168, y: 128, label: "Rabat" },
  sale: { x: 170, y: 125, label: "Salé" },
  casablanca: { x: 145, y: 148, label: "Casablanca" },
  kenitra: { x: 184, y: 108, label: "Kénitra" },
  tanger: { x: 205, y: 52, label: "Tanger" },
  fes: { x: 245, y: 122, label: "Fès" },
  meknes: { x: 222, y: 128, label: "Meknès" },
  marrakech: { x: 148, y: 218, label: "Marrakech" },
  agadir: { x: 96, y: 268, label: "Agadir" },
  oujda: { x: 348, y: 118, label: "Oujda" },
};

const STEPS = [
  { key: "pending", label: "Reçue" },
  { key: "confirmed", label: "Préparée" },
  { key: "shipped", label: "En route" },
  { key: "delivered", label: "Livrée" },
];

function normalizeCity(cityName: string): string {
  return cityName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export default function OrderTrackingMap({
  city,
  status,
  orderId,
}: OrderTrackingMapProps) {
  const origin = { x: 169, y: 126, label: "Hub Beautys • Salé / Rabat" };
  const normalized = normalizeCity(city || "");
  const matchedKey = Object.keys(CITY_COORDS).find((key) =>
    normalized.includes(key),
  );
  const destination = matchedKey
    ? CITY_COORDS[matchedKey]
    : { x: 155, y: 155, label: city || "Votre ville" };

  const normalizedStatus = status.toLowerCase();
  const stepIndex = STEPS.findIndex((step) => step.key === normalizedStatus);
  const currentStepIndex = stepIndex >= 0 ? stepIndex : 0;
  const progressRatio =
    normalizedStatus === "delivered"
      ? 1
      : normalizedStatus === "shipped"
        ? 0.72
        : normalizedStatus === "confirmed"
          ? 0.35
          : 0.1;

  const truckX = origin.x + (destination.x - origin.x) * progressRatio;
  const truckY =
    origin.y +
    (destination.y - origin.y) * progressRatio -
    Math.sin(progressRatio * Math.PI) * 22;

  return (
    <div className="mt-5 space-y-4 border-t border-[#EAE6E1] pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#1F1F1F]">
            Carte de suivi • #{orderId.slice(0, 8)}
          </p>
          <p className="mt-0.5 text-xs text-[#6B655F]">
            Départ : <span className="font-semibold text-[#1F1F1F]">{origin.label}</span>{" "}
            → Destination :{" "}
            <span className="font-semibold text-[#9D2E6B]">{destination.label}</span>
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
                className={`h-1.5 w-full ${active ? "bg-[#1F1F1F]" : "bg-[#EAE6E1]"}`}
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

      <div className="relative h-64 w-full overflow-hidden border border-[#EAE6E1] bg-[#FAF8F6] sm:h-72">
        <svg
          viewBox="0 0 420 340"
          className="h-full w-full"
          role="img"
          aria-label={`Carte de livraison vers ${destination.label}`}
        >
          <rect x="0" y="0" width="420" height="340" fill="#FAF8F6" />
          <g stroke="#EFECE8" strokeWidth="1">
            <line x1="0" y1="85" x2="420" y2="85" />
            <line x1="0" y1="170" x2="420" y2="170" />
            <line x1="0" y1="255" x2="420" y2="255" />
            <line x1="105" y1="0" x2="105" y2="340" />
            <line x1="210" y1="0" x2="210" y2="340" />
            <line x1="315" y1="0" x2="315" y2="340" />
          </g>
          <path
            d="M198 34 L222 46 L235 66 L268 78 L315 88 L372 104 L362 138 L328 152 L288 158 L254 182 L226 214 L205 256 L176 292 L138 320 L102 325 L78 295 L88 258 L112 224 L126 184 L138 144 L164 106 L182 68 Z"
            fill="#FFFFFF"
            stroke="#D6CFC7"
            strokeWidth="2"
          />
          {Object.entries(CITY_COORDS).map(([key, coordinates]) => (
            <g key={key}>
              <circle cx={coordinates.x} cy={coordinates.y} r="3" fill="#B8B0A6" />
              <text x={coordinates.x + 6} y={coordinates.y + 3} fontSize="8.5" fill="#757575">
                {coordinates.label}
              </text>
            </g>
          ))}
          <path
            d={`M ${origin.x} ${origin.y} Q ${(origin.x + destination.x) / 2} ${
              Math.min(origin.y, destination.y) - 22
            } ${destination.x} ${destination.y}`}
            fill="none"
            stroke="#9D2E6B"
            strokeWidth="2.5"
            strokeDasharray="5 4"
          />
          <circle cx={origin.x} cy={origin.y} r="5.5" fill="#1F1F1F" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx={destination.x} cy={destination.y} r="6.5" fill="#9D2E6B" stroke="#FFFFFF" strokeWidth="2" />
          <text x={destination.x + 9} y={destination.y - 6} fontSize="10" fontWeight="700" fill="#1F1F1F">
            {destination.label}
          </text>
          <g transform={`translate(${truckX}, ${truckY})`}>
            <circle r="9" fill="#9D2E6B" fillOpacity="0.18" />
            <circle r="4.5" fill="#9D2E6B" stroke="#FFFFFF" strokeWidth="1.5" />
          </g>
        </svg>
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between border border-[#EAE6E1] bg-white/95 px-3 py-2 text-[11.5px]">
          <span className="text-[#2D2D2D]">
            Ville de livraison : <strong>{destination.label}</strong>
          </span>
          <span className="font-bold text-[#1F1F1F]">Délai estimé : 24h – 48h</span>
        </div>
      </div>
    </div>
  );
}
