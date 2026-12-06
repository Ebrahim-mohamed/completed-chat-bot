import { NextResponse } from "next/server";
import { ADMIN_API_KEY } from "@/lib/backendConfig";
import { SESSION_COOKIE_NAME } from "@/lib/auth/jwt";

const TIMEOUT_MS = 30000;

type Method = "GET" | "POST" | "PATCH" | "DELETE";

export interface BackendResult {
  status: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any;
}

// The token expired or was revoked: clear the cookie so the UI goes to login.
export function sessionExpiredResponse(): NextResponse {
  const res = NextResponse.json(
    {
      error: "Your session expired. Please log in again.",
      code: "session_expired",
    },
    { status: 401 }
  );
  res.cookies.set(SESSION_COOKIE_NAME, "", { path: "/", maxAge: 0 });
  return res;
}

export function detailMessage(detail: unknown, fallback: string): string {
  if (typeof detail === "string" && detail) return detail;

  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: unknown };
    if (typeof first?.msg === "string") return `Invalid input: ${first.msg}`;
  }

  return fallback;
}

// One call to the backend with the admin key (server only) and the user's
// bearer token. Throws on a network error.
export async function bearerFetch(
  url: string,
  method: Method,
  token: string,
  body?: unknown
): Promise<BackendResult> {
  const headers: Record<string, string> = {
    "X-Admin-Api-Key": ADMIN_API_KEY,
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (res.status === 204) {
    return { status: 204, data: null };
  }

  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

// Turns a failed backend result into the response for the browser.
export function errorResponse(result: BackendResult): NextResponse {
  const message = detailMessage(
    result.data?.detail,
    "Something went wrong, try again."
  );

  console.error(`[users-api] backend returned ${result.status}: ${message}`);

  if (result.status === 401) {
    if (/token/i.test(message)) return sessionExpiredResponse();

    if (/admin api key/i.test(message)) {
      return NextResponse.json(
        { error: "The user service is not configured correctly." },
        { status: 502 }
      );
    }

    return NextResponse.json({ error: message }, { status: 401 });
  }

  if ([400, 403, 404, 409, 422, 423].includes(result.status)) {
    return NextResponse.json({ error: message }, { status: result.status });
  }

  return NextResponse.json(
    { error: "Something went wrong, try again." },
    { status: 502 }
  );
}

// Calls the backend and passes the result on as it is.
export async function callBearerBackend(
  url: string,
  method: Method,
  token: string,
  body?: unknown
): Promise<NextResponse> {
  try {
    const result = await bearerFetch(url, method, token, body);

    if (result.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    if (result.status >= 200 && result.status < 300) {
      return NextResponse.json(result.data, { status: result.status });
    }

    return errorResponse(result);
  } catch (err) {
    console.error(`[users-api] ${method} ${url} failed:`, err);
    return NextResponse.json(
      { error: "Failed to reach the user service." },
      { status: 502 }
    );
  }
}