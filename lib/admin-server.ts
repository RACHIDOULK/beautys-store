import { createClient } from "@supabase/supabase-js";

type AuthorizationResult =
  | {
      authorized: true;
      email: string;
      supabaseUrl: string;
      serviceRoleKey: string;
    }
  | { authorized: false; response: Response };

export function errorResponse(message: string, status: number) {
  return Response.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function authorizeAdmin(request: Request): Promise<AuthorizationResult> {
  const authorization = request.headers.get("authorization");
  const tokenMatch = authorization?.match(/^Bearer\s+(.+)$/i);

  if (!tokenMatch) {
    return {
      authorized: false,
      response: errorResponse("يلزم تسجيل الدخول.", 401),
    };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!supabaseUrl || !anonKey || !serviceRoleKey || !adminEmail) {
    console.error("Admin API is missing required server environment variables.");
    return {
      authorized: false,
      response: errorResponse("إعدادات لوحة الإدارة غير مكتملة.", 503),
    };
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
  const { data, error } = await authClient.auth.getUser(tokenMatch[1]);

  if (error) {
    if (error.status !== 401) {
      console.error("Admin API could not verify the user's session:", error.message);
    }
    return {
      authorized: false,
      response: errorResponse("جلسة الدخول غير صالحة.", error.status === 401 ? 401 : 503),
    };
  }
  if (!data.user) {
    return {
      authorized: false,
      response: errorResponse("جلسة الدخول غير صالحة.", 401),
    };
  }

  const email = data.user.email?.trim();
  if (!email || email.toLowerCase() !== adminEmail) {
    return {
      authorized: false,
      response: errorResponse("ليس لديك صلاحية الوصول إلى لوحة الإدارة.", 403),
    };
  }

  return {
    authorized: true,
    email,
    supabaseUrl,
    serviceRoleKey,
  };
}
