import { NextRequest, NextResponse } from "next/server";
import {
  signSession,
  resolveExpirySeconds,
  sessionCookieOptions,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/jwt";
import { normalizeRole } from "@/lib/auth/permissions";
import { AUTH_LOGIN_ENDPOINT, ADMIN_API_KEY } from "@/lib/backendConfig";
import type { BackendLoginResponse } from "@/lib/auth/types";

export async function POST(req: NextRequest) {
  let body: {
    first_name?: unknown;
    second_name?: unknown;
    password?: unknown;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { first_name, second_name, password } = body;

  if (
    typeof first_name !== "string" ||
    typeof second_name !== "string" ||
    typeof password !== "string" ||
    !first_name.trim() ||
    !second_name.trim() ||
    !password
  ) {
    return NextResponse.json(
      { error: "First name, second name and password are required." },
      { status: 400 }
    );
  }

  let res: Response;

  try {
    res = await fetch(AUTH_LOGIN_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Api-Key": ADMIN_API_KEY,
        Accept: "application/json",
      },
      body: JSON.stringify({
        first_name: first_name.trim(),
        second_name: second_name.trim(),
        password,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
  } catch (err) {
    console.error("[/api/auth/login] backend call failed:", err);
    return NextResponse.json(
      { error: "Login is temporarily unavailable. Please try again." },
      { status: 503 }
    );
  }

  if (res.status === 401) {
    const data = await res.json().catch(() => null);
    const detail = typeof data?.detail === "string" ? data.detail : "";

    // A wrong admin key is a server problem, not a wrong password.
    if (/admin api key/i.test(detail)) {
      console.error("[/api/auth/login] the admin API key was rejected");
      return NextResponse.json(
        { error: "Login is not configured correctly." },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { error: "Invalid name or password." },
      { status: 401 }
    );
  }

  if (res.status === 423) {
    return NextResponse.json(
      { error: "Too many failed attempts; try again in 15 minutes." },
      { status: 423 }
    );
  }

  if (res.status === 404) {
    return NextResponse.json(
      { error: "Login is not enabled on the server." },
      { status: 404 }
    );
  }

  if (res.status === 422) {
    return NextResponse.json(
      { error: "Please check the name and password you entered." },
      { status: 422 }
    );
  }

  if (!res.ok) {
    console.error(`[/api/auth/login] backend returned ${res.status}`);
    return NextResponse.json(
      { error: "Login is temporarily unavailable. Please try again." },
      { status: 502 }
    );
  }

  const data: BackendLoginResponse = await res.json();
  const user = data.user;

  const name = `${user.first_name} ${user.second_name}`.trim();
  const mustChange = data.must_change_password === true;
  const expiresAtMs = Date.parse(data.expires_at);
  const expSeconds = resolveExpirySeconds(expiresAtMs);

  const token = await signSession(
    {
      sub: user.id,
      user_id: user.id,
      first_name: user.first_name,
      second_name: user.second_name,
      name,
      role: normalizeRole(user.role),
      token: data.token,
      must_change_password: mustChange,
    },
    expiresAtMs
  );

  const response = NextResponse.json({
    user: {
      id: user.id,
      first_name: user.first_name,
      second_name: user.second_name,
      name,
      role: normalizeRole(user.role),
    },
    must_change_password: mustChange,
  });

  response.cookies.set(
    SESSION_COOKIE_NAME,
    token,
    sessionCookieOptions(expSeconds)
  );

  return response;
}