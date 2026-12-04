import { createClient } from "@supabase/supabase-js";
import { authorizeAdmin, errorResponse } from "@/lib/admin-server";

type ProductInput = {
  brand: string;
  name: string;
  price: number;
  old_price: number | null;
  rating: number;
  image_url: string;
  description: string;
  category: "Parfums" | "Maquillage" | "Soin" | "Cheveux";
};

function parseProduct(input: unknown): ProductInput | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return null;
  }

  const product = input as Record<string, unknown>;
  const { brand, name, price, old_price, rating, image_url, description, category } = product;

  if (
    typeof brand !== "string" ||
    brand.trim().length === 0 ||
    brand.length > 200 ||
    typeof name !== "string" ||
    name.trim().length === 0 ||
    name.length > 200 ||
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price <= 0 ||
    (old_price !== null &&
      (typeof old_price !== "number" ||
        !Number.isFinite(old_price) ||
        old_price <= 0)) ||
    typeof rating !== "number" ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    typeof image_url !== "string" ||
    image_url.length > 2048 ||
    typeof description !== "string" ||
    description.length > 10000 ||
    (category !== "Parfums" &&
      category !== "Maquillage" &&
      category !== "Soin" &&
      category !== "Cheveux")
  ) {
    return null;
  }

  let imageUrl: URL;
  try {
    imageUrl = new URL(image_url);
  } catch {
    return null;
  }

  if (imageUrl.protocol !== "http:" && imageUrl.protocol !== "https:") {
    return null;
  }

  return {
    brand: brand.trim(),
    name: name.trim(),
    price,
    old_price,
    rating,
    image_url: imageUrl.toString(),
    description,
    category,
  };
}

export async function GET(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.authorized) return authorization.response;

  return Response.json(
    { email: authorization.email },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.authorized) return authorization.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("بيانات الطلب غير صالحة.", 400);
  }

  const product = parseProduct(body);
  if (!product) {
    return errorResponse("تحقق من بيانات المنتج وأعد المحاولة.", 400);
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
  const { error } = await adminClient.from("products").insert([product]);

  if (error) {
    console.error("Admin API could not insert a product:", error.message);
    return errorResponse("تعذر إضافة المنتج. تحقق من قاعدة البيانات.", 500);
  }

  return Response.json(
    { message: "تم إضافة المنتج بنجاح." },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
