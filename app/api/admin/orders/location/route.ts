import { createClient } from "@supabase/supabase-js";
import { authorizeAdmin, errorResponse } from "@/lib/admin-server";
import { parseCoordinates } from "@/lib/order-tracking-geo";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.authorized) return authorization.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Données de localisation invalides.", 400);
  }
  const isUuid = (value: unknown): value is string =>
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    );
  if (!isRecord(body)) {
    return errorResponse("Données de localisation invalides.", 400);
  }

  let orderIds: string[];
  if (Array.isArray(body.orderIds)) {
    if (
      body.orderIds.length === 0 ||
      body.orderIds.length > 500 ||
      !body.orderIds.every(isUuid)
    ) {
      return errorResponse("Données de localisation invalides.", 400);
    }
    orderIds = [...new Set(body.orderIds)];
  } else if (isUuid(body.orderId)) {
    orderIds = [body.orderId];
  } else {
    return errorResponse("Données de localisation invalides.", 400);
  }

  const clearingLocation =
    body.courierLat === null && body.courierLng === null;
  const coordinates = clearingLocation
    ? null
    : parseCoordinates(body.courierLat, body.courierLng);
  if (!clearingLocation && !coordinates) {
    return errorResponse("Coordonnées de localisation invalides.", 400);
  }

  const adminClient = createClient(
    authorization.supabaseUrl,
    authorization.serviceRoleKey,
    {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    },
  );
  const { data, error } = await adminClient
    .from("orders")
    .update({
      courier_lat: coordinates?.lat ?? null,
      courier_lng: coordinates?.lng ?? null,
      courier_location_updated_at: coordinates ? new Date().toISOString() : null,
    })
    .in("id", orderIds)
    .eq("status", "shipped")
    .select("id");

  if (error) {
    console.error("Admin API could not update courier location:", error.message);
    return errorResponse("Impossible d’actualiser la position du livreur.", 500);
  }
  if (!data?.length) {
    return errorResponse(
      "Le suivi de position est disponible uniquement pour une commande expédiée.",
      409,
    );
  }

  return Response.json(
    { message: "Position actualisée.", updatedCount: data.length },
    { headers: { "Cache-Control": "no-store" } },
  );
}
