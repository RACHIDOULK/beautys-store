import { createClient } from "@supabase/supabase-js";
import { errorResponse } from "@/lib/admin-server";

type TrackedOrderRecord = {
  id: string;
  status: string;
  customer_name: string | null;
  phone: string | null;
  city: string | null;
  total_amount: number | null;
  created_at: string | null;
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

function toResponseOrder(order: TrackedOrderRecord) {
  return {
    id: order.id,
    status: order.status,
    customer_name: order.customer_name,
    city: order.city,
    total_amount: order.total_amount,
    created_at: order.created_at,
  };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Données de suivi invalides.", 400);
  }

  if (!isRecord(body) || typeof body.query !== "string") {
    return errorResponse("Données de suivi invalides.", 400);
  }

  const query = body.query.trim();
  if (query.length < 8 || query.length > 40) {
    return errorResponse("Saisissez un téléphone ou un numéro de commande valide.", 400);
  }

  const authorizationHeader = request.headers.get("authorization");
  const tokenMatch = authorizationHeader?.match(/^Bearer\s+(.+)$/i);
  if (!tokenMatch) {
    return errorResponse(
      "Connectez-vous au compte utilisé pour passer la commande.",
      401,
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error("Order tracking API is missing required server environment variables.");
    return errorResponse("Le suivi des commandes est momentanément indisponible.", 503);
  }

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

  const orderClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
  const { data: orders, error } = await orderClient
    .from("orders")
    .select("id, status, customer_name, phone, city, total_amount, created_at")
    .eq("user_id", authData.user.id)
    .order("created_at", { ascending: false })
    .limit(500)
    .returns<TrackedOrderRecord[]>();

  if (error) {
    console.error("Order tracking API could not fetch the user's orders:", error.message);
    return errorResponse("Le suivi des commandes est momentanément indisponible.", 500);
  }

  const userOrders = orders ?? [];
  const digits = query.replace(/\D/g, "");
  const looksLikePhone = /^[+\d\s().-]+$/.test(query) && digits.length >= 9;
  let matches: TrackedOrderRecord[];

  if (looksLikePhone) {
    const normalizedQuery = normalizePhone(query);
    matches = userOrders.filter(
      (order) =>
        typeof order.phone === "string" &&
        normalizePhone(order.phone) === normalizedQuery,
    );
  } else {
    const orderIdPrefix = query
      .replace(/^#/, "")
      .replace(/-/g, "")
      .toLowerCase();
    if (!/^[0-9a-f]{8,32}$/.test(orderIdPrefix)) {
      return errorResponse("Saisissez un téléphone ou un numéro de commande valide.", 400);
    }
    matches = userOrders.filter((order) =>
      order.id.replace(/-/g, "").toLowerCase().startsWith(orderIdPrefix),
    );
    if (matches.length > 1) {
      return errorResponse(
        "Plusieurs commandes correspondent. Saisissez davantage de caractères.",
        409,
      );
    }
  }

  if (matches.length === 0) {
    return errorResponse(
      "Aucune commande ne correspond à cette recherche dans votre compte.",
      404,
    );
  }
  if (matches.some((order) => typeof order.status !== "string")) {
    console.error("Order tracking API encountered an invalid order status.");
    return errorResponse("Le suivi des commandes est momentanément indisponible.", 500);
  }

  return Response.json(
    { orders: matches.map(toResponseOrder) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
