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
  is_bestseller: boolean;
};

function parseProduct(input: unknown): ProductInput | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return null;
  }

  const product = input as Record<string, unknown>;
  const {
    brand,
    name,
    price,
    old_price,
    rating,
    image_url,
    description,
    category,
    is_bestseller,
  } = product;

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
      category !== "Cheveux") ||
    (is_bestseller !== undefined && typeof is_bestseller !== "boolean") ||
    (is_bestseller === true && category !== "Parfums")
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
    is_bestseller: is_bestseller === true,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function createAdminClient(supabaseUrl: string, serviceRoleKey: string) {
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}

export async function GET(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.authorized) return authorization.response;

  const adminClient = createAdminClient(
    authorization.supabaseUrl,
    authorization.serviceRoleKey,
  );
  const { data: products, error } = await adminClient
    .from("products")
    .select("id, brand, name, category, is_bestseller")
    .order("name", { ascending: true });

  if (error) {
    console.error("Admin API could not fetch products:", error.message);
    return errorResponse("تعذر تحميل المنتجات.", 500);
  }

  return Response.json(
    { email: authorization.email, products },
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

  const adminClient = createAdminClient(
    authorization.supabaseUrl,
    authorization.serviceRoleKey,
  );
  const { data: createdProduct, error } = await adminClient
    .from("products")
    .insert([product])
    .select("id, brand, name, category, is_bestseller")
    .single();

  if (error || !createdProduct) {
    console.error("Admin API could not insert a product:", error.message);
    return errorResponse("تعذر إضافة المنتج. تحقق من قاعدة البيانات.", 500);
  }

  return Response.json(
    { message: "تم إضافة المنتج بنجاح.", product: createdProduct },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}

export async function PATCH(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.authorized) return authorization.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("بيانات الطلب غير صالحة.", 400);
  }

  if (
    !isRecord(body) ||
    typeof body.productId !== "number" ||
    !Number.isInteger(body.productId) ||
    body.productId <= 0 ||
    typeof body.is_bestseller !== "boolean"
  ) {
    return errorResponse("تحقق من بيانات المنتج وأعد المحاولة.", 400);
  }

  const adminClient = createAdminClient(
    authorization.supabaseUrl,
    authorization.serviceRoleKey,
  );
  const { data: product, error: productError } = await adminClient
    .from("products")
    .select("id, category")
    .eq("id", body.productId)
    .maybeSingle();

  if (productError) {
    console.error("Admin API could not look up a product:", productError.message);
    return errorResponse("تعذر تحديث المنتج.", 500);
  }
  if (!product) {
    return errorResponse("المنتج غير موجود.", 404);
  }
  if (body.is_bestseller && product.category !== "Parfums") {
    return errorResponse("يمكن اختيار منتجات قسم Parfums فقط لهذا العرض.", 400);
  }

  const { error } = await adminClient
    .from("products")
    .update({ is_bestseller: body.is_bestseller })
    .eq("id", body.productId);

  if (error) {
    console.error("Admin API could not update a product:", error.message);
    return errorResponse("تعذر تحديث المنتج.", 500);
  }

  return Response.json(
    { message: "تم تحديث أهلية المنتج للعرض." },
    { headers: { "Cache-Control": "no-store" } },
  );
}
