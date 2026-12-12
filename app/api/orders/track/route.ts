import { createClient } from "@supabase/supabase-js";
import { errorResponse } from "@/lib/admin-server";
import {
  COURIER_LOCATION_MAX_AGE_MS,
  VISIBILITY_RADIUS_KM,
  getDistanceKm,
  parseCoordinates,
} from "@/lib/order-tracking-geo";

type TrackedOrderRecord = {
  id: string;
  status: string;
  customer_name: string | null;
  phone: string | null;
  city: string | null;
  total_amount: number | null;
  created_at: string | null;
  courier_lat: number | null;
  courier_lng: number | null;
  dest_lat: number | null;
  dest_lng: number | null;
  courier_location_updated_at: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  const nationalNumber = digits.startsWith("212")
    ? digits.slice(3)
    : digits;
  return nationalNumber.replace(/^0/, "");
}

function toResponseOrder(order: TrackedOrderRecord, now: number) {
  const courierCoordinates = parseCoordinates(
    order.courier_lat,
    order.courier_lng,
  );
  const destinationCoordinates = parseCoordinates(
    order.dest_lat,
    order.dest_lng,
  );
  const distanceKm =
    courierCoordinates && destinationCoordinates
      ? getDistanceKm(courierCoordinates, destinationCoordinates)
      : null;
  const locationUpdatedAt = order.courier_location_updated_at
    ? Date.parse(order.courier_location_updated_at)
    : Number.NaN;
  const updatedAt = order.courier_location_updated_at;
  const locationAge = now - locationUpdatedAt;
  let courierLocation: {
    lat: number;
    lng: number;
    updatedAt: string;
    distanceKm: number;
  } | null = null;
  if (
    order.status === "shipped" &&
    courierCoordinates &&
    destinationCoordinates &&
    distanceKm !== null &&
    updatedAt &&
    Number.isFinite(locationUpdatedAt) &&
    locationAge >= 0 &&
    locationAge <= COURIER_LOCATION_MAX_AGE_MS &&
    distanceKm <= VISIBILITY_RADIUS_KM
  ) {
    courierLocation = { ...courierCoordinates, updatedAt, distanceKm };
  }

  return {
    id: order.id,
    status: order.status,
    customer_name: order.customer_name,
    city: order.city,
    total_amount: order.total_amount,
    created_at: order.created_at,
    courierLocation,
    destinationCoordinates: courierLocation ? destinationCoordinates : null,
    hasPreciseDestination: destinationCoordinates !== null,
  };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Données de suivi invalides.", 400);
  }

  if (
    !isRecord(body) ||
    typeof body.phone !== "string" ||
    typeof body.orderId !== "string"
  ) {
    return errorResponse("Données de suivi invalides.", 400);
  }

  const phone = body.phone.trim();
  const orderIdInput = body.orderId.trim().replace(/^#/, "");
  const normalizedPhone = normalizePhone(phone);
  const isFullOrderId =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      orderIdInput,
    ) || /^[0-9a-f]{32}$/i.test(orderIdInput);
  const isOrderIdPrefix = /^[0-9a-f]{8,31}$/i.test(orderIdInput);
  const compactOrderId = orderIdInput.replace(/-/g, "").toLowerCase();
  if (
    phone.length > 40 ||
    normalizedPhone.length < 9 ||
    orderIdInput.length > 40 ||
    (!isFullOrderId && !isOrderIdPrefix)
  ) {
    return errorResponse(
      "Saisissez un téléphone et un Order ID valide.",
      400,
    );
  }

  const authorizationHeader = request.headers.get("authorization");
  const tokenMatch = authorizationHeader?.match(/^Bearer\s+(.+)$/i);
  if (isOrderIdPrefix && !tokenMatch) {
    return errorResponse(
      "Pour utiliser un Order ID partiel, connectez-vous ou saisissez l’ID complet.",
      401,
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !serviceRoleKey || (isOrderIdPrefix && !anonKey)) {
    console.error("Order tracking API is missing required server environment variables.");
    return errorResponse("Le suivi des commandes est momentanément indisponible.", 503);
  }

  let userId: string | null = null;
  if (isOrderIdPrefix && tokenMatch && anonKey) {
    const authClient = createClient(supabaseUrl, anonKey, {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser(
      tokenMatch[1],
    );
    if (authError || !authData.user) {
      if (authError && authError.status !== 401) {
        console.error("Order tracking API could not verify the user's session:", authError.message);
      }
      return errorResponse("Votre session a expiré. Connectez-vous à nouveau.", 401);
    }
    userId = authData.user.id;
  }

  const orderClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
  let orders: TrackedOrderRecord[] | null = null;
  let queryError: string | null = null;
  if (isFullOrderId) {
    const orderId = [
      compactOrderId.slice(0, 8),
      compactOrderId.slice(8, 12),
      compactOrderId.slice(12, 16),
      compactOrderId.slice(16, 20),
      compactOrderId.slice(20),
    ].join("-");
    const result = await orderClient
      .from("orders")
      .select(
        "id, status, customer_name, phone, city, total_amount, created_at, courier_lat, courier_lng, dest_lat, dest_lng, courier_location_updated_at",
      )
      .eq("id", orderId)
      .returns<TrackedOrderRecord[]>();
    orders = result.data;
    queryError = result.error?.message ?? null;
  } else if (userId) {
    const result = await orderClient
      .from("orders")
      .select(
        "id, status, customer_name, phone, city, total_amount, created_at, courier_lat, courier_lng, dest_lat, dest_lng, courier_location_updated_at",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(500)
      .returns<TrackedOrderRecord[]>();
    orders = result.data;
    queryError = result.error?.message ?? null;
  }
  if (queryError) {
    console.error("Order tracking API could not fetch the order:", queryError);
    return errorResponse("Le suivi des commandes est momentanément indisponible.", 500);
  }

  const matches = (orders ?? []).filter(
    (order) =>
      (isFullOrderId ||
        order.id.replace(/-/g, "").toLowerCase().startsWith(compactOrderId)) &&
      typeof order.phone === "string" &&
      normalizePhone(order.phone) === normalizedPhone,
  );
  if (matches.length > 1) {
    return errorResponse(
      "Plusieurs commandes correspondent. Saisissez davantage de caractères.",
      409,
    );
  }

  const order = matches[0];
  if (!order) {
    return errorResponse(
      "Aucune commande ne correspond à ce téléphone et à cet Order ID.",
      404,
    );
  }
  if (typeof order.status !== "string") {
    console.error("Order tracking API encountered an invalid order status.");
    return errorResponse("Le suivi des commandes est momentanément indisponible.", 500);
  }

  return Response.json(
    { orders: [toResponseOrder(order, Date.now())] },
    { headers: { "Cache-Control": "no-store" } },
  );
}
