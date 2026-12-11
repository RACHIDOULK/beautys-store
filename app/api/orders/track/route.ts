import { createClient } from "@supabase/supabase-js";
import { errorResponse } from "@/lib/admin-server";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Données de suivi invalides.", 400);
  }

  if (!isRecord(body)) {
    return errorResponse("Données de suivi invalides.", 400);
  }

  const orderId = typeof body.orderId === "string" ? body.orderId.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  if (!isUuid(orderId) || phone.length < 3 || phone.length > 40) {
    return errorResponse("Vérifiez le numéro de commande et le téléphone.", 400);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Order tracking API is missing required server environment variables.");
    return errorResponse("Le suivi des commandes est momentanément indisponible.", 503);
  }

  const orderClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
  const { data: order, error } = await orderClient
    .from("orders")
    .select("id, status, customer_name, phone, city, total_amount, created_at")
    .eq("id", orderId)
    .maybeSingle();

  if (error) {
    console.error("Order tracking API could not fetch an order:", error.message);
    return errorResponse("Le suivi des commandes est momentanément indisponible.", 500);
  }
  if (!order) {
    return errorResponse(
      "Aucune commande ne correspond à ces informations. Vérifiez votre saisie.",
      404,
    );
  }
  if (typeof order.status !== "string") {
    console.error("Order tracking API encountered an invalid order status.");
    return errorResponse("Le suivi des commandes est momentanément indisponible.", 500);
  }
  if (
    typeof order.phone !== "string" ||
    order.phone.replace(/\D/g, "") !== phone.replace(/\D/g, "")
  ) {
    return errorResponse(
      "Aucune commande ne correspond à ces informations. Vérifiez votre saisie.",
      404,
    );
  }

  return Response.json(
    {
      order: {
        id: order.id,
        status: order.status,
        customer_name: order.customer_name,
        city: order.city,
        total_amount: order.total_amount,
        created_at: order.created_at,
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
