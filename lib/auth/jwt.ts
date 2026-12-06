import { SignJWT, jwtVerify } from "jose";
import type { SessionPayload } from "./types";
import { normalizeRole } from "./permissions";

// Hardcoded on purpose — no env vars.
const JWT_SECRET = new TextEncoder().encode(
  "raylab-chat-app-super-secret-jwt-key-2026"
);
const JWT_ALG = "HS256";

// Used only when the backend's expires_at is missing or already in the past.
const DEFAULT_SESSION_SECONDS = 12 * 60 * 60;

export const SESSION_COOKIE_NAME = "session_token";

// Expiry (in epoch seconds) of the session. It follows the backend token's
// expires_at so the cookie and the token end together.
export function resolveExpirySeconds(expiresAtMs?: number): number {
  const now = Math.floor(Date.now() / 1000);

  if (typeof expiresAtMs === "number" && Number.isFinite(expiresAtMs)) {
    const exp = Math.floor(expiresAtMs / 1000);
    if (exp > now) return exp;
  }

  return now + DEFAULT_SESSION_SECONDS;
}

export function sessionCookieOptions(expSeconds: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: false, // set true once served over HTTPS
    path: "/",
    maxAge: Math.max(1, expSeconds - Math.floor(Date.now() / 1000)),
  };
}

export async function signSession(
  payload: SessionPayload,
  expiresAtMs?: number
): Promise<string> {
  return await new SignJWT({
    sub: payload.sub,
    user_id: payload.user_id,
    first_name: payload.first_name,
    second_name: payload.second_name,
    name: payload.name,
    role: payload.role,
    token: payload.token,
    must_change_password: payload.must_change_password,
  })
    .setProtectedHeader({ alg: JWT_ALG })
    .setIssuedAt()
    .setExpirationTime(resolveExpirySeconds(expiresAtMs))
    .sign(JWT_SECRET);
}

// Returns null for a bad, expired or old-format cookie (old cookies have no
// backend token and a numeric user_id), which sends the user to the login page.
export async function verifySession(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);

    if (
      typeof payload.sub !== "string" ||
      typeof payload.user_id !== "string" ||
      !payload.user_id ||
      typeof payload.token !== "string" ||
      !payload.token ||
      typeof payload.role !== "string" ||
      typeof payload.name !== "string"
    ) {
      return null;
    }

    return {
      sub: payload.sub,
      user_id: payload.user_id,
      first_name:
        typeof payload.first_name === "string" ? payload.first_name : "",
      second_name:
        typeof payload.second_name === "string" ? payload.second_name : "",
      name: payload.name,
      role: normalizeRole(payload.role),
      token: payload.token,
      must_change_password: payload.must_change_password === true,
      exp: typeof payload.exp === "number" ? payload.exp : undefined,
    };
  } catch {
    return null;
  }
}