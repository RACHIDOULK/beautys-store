export type Coordinates = {
  lat: number;
  lng: number;
};

export type CityCoordinates = Coordinates & {
  label: string;
};

export const MOROCCO_CITIES: Record<string, CityCoordinates> = {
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

const DEFAULT_CITY: CityCoordinates = {
  lat: 33.57311,
  lng: -7.589843,
  label: "Maroc",
};

export const COURIER_VISIBILITY_RADIUS_KM = 10;
export const COURIER_LOCATION_MAX_AGE_MS = 90_000;

export function findCityCoordinates(city: string): CityCoordinates | null {
  const normalizedCity = city
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
  const matchedCity = Object.keys(MOROCCO_CITIES).find((key) =>
    normalizedCity.includes(key),
  );
  return matchedCity ? MOROCCO_CITIES[matchedCity] : null;
}

export function resolveCityCoordinates(city: string): CityCoordinates {
  return (
    findCityCoordinates(city) ?? {
      ...DEFAULT_CITY,
      label: city || DEFAULT_CITY.label,
    }
  );
}

export function parseCoordinates(
  lat: unknown,
  lng: unknown,
): Coordinates | null {
  if (
    typeof lat !== "number" ||
    !Number.isFinite(lat) ||
    lat < -90 ||
    lat > 90 ||
    typeof lng !== "number" ||
    !Number.isFinite(lng) ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }
  return { lat, lng };
}

export function getDistanceKm(from: Coordinates, to: Coordinates): number {
  const earthRadiusKm = 6371;
  const deltaLatitude = ((to.lat - from.lat) * Math.PI) / 180;
  const deltaLongitude = ((to.lng - from.lng) * Math.PI) / 180;
  const haversine =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos((from.lat * Math.PI) / 180) *
      Math.cos((to.lat * Math.PI) / 180) *
      Math.sin(deltaLongitude / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}
