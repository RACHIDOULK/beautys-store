import { createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_SESSION_COOKIE = "beautys_admin_auth";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 24;

type AdminSessionPayload = {
  email: string;
  expiresAt: number;
};

function getSessionSecret(): string | null {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return serviceRoleKey ? `beautys-admin-session:${serviceRoleKey}` : null;
}

export function createAdminSessionToken(email: string): string | null {
  const secret = getSessionSecret();
  const normalizedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!secret || !normalizedEmail || email.trim().toLowerCase() !== normalizedEmail) {
    return null;
  }

  const payload: AdminSessionPayload = {
    email: normalizedEmail,
    expiresAt: Date.now() + ADMIN_SESSION_MAX_AGE * 1000,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");

  return `${encodedPayload}.${signature}`;
}

export function isValidAdminSessionToken(token?: string): boolean {
  if (!token) return false;

  const secret = getSessionSecret();
  const normalizedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!secret || !normalizedEmail) return false;

  const [encodedPayload, providedSignature, extraPart] = token.split(".");
  if (!encodedPayload || !providedSignature || extraPart !== undefined) return false;

  const expectedSignature = createHmac("sha256", secret)
    .update(encodedPayload)
    .digest();
  let suppliedSignature: Buffer;
  try {
    suppliedSignature = Buffer.from(providedSignature, "base64url");
  } catch {
    return false;
  }

  if (
    suppliedSignature.length !== expectedSignature.length ||
    !timingSafeEqual(suppliedSignature, expectedSignature)
  ) {
    return false;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    ) as Partial<AdminSessionPayload>;
    return (
      payload.email === normalizedEmail &&
      typeof payload.expiresAt === "number" &&
      payload.expiresAt > Date.now()
    );
  } catch {
    return false;
  }
}
