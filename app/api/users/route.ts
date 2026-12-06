import { NextRequest, NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth/guard";
import { ALL_ROLES, canManageUsers, creatableRoles } from "@/lib/auth/permissions";
import { USERS_ENDPOINT } from "@/lib/backendConfig";
import { callBearerBackend } from "@/lib/usersProxy";
import type { UserRole } from "@/lib/auth/types";

export const dynamic = "force-dynamic";

// GET /api/users?role=&limit=&cursor=  -> { items, next_cursor }
export async function GET(req: NextRequest) {
  const session = await getRequestSession(req);

  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  if (!canManageUsers(session.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const incoming = req.nextUrl.searchParams;
  const params = new URLSearchParams();

  const role = incoming.get("role");
  if (role) {
    if (!ALL_ROLES.includes(role as UserRole)) {
      return NextResponse.json({ error: "Invalid role." }, { status: 400 });
    }
    params.set("role", role);
  }

  const limitRaw = incoming.get("limit");
  if (limitRaw) {
    const limit = Number(limitRaw);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return NextResponse.json(
        { error: "'limit' must be a number from 1 to 100." },
        { status: 400 }
      );
    }
    params.set("limit", String(limit));
  }

  const cursor = incoming.get("cursor");
  if (cursor) params.set("cursor", cursor);

  const query = params.toString();
  const url = query ? `${USERS_ENDPOINT}?${query}` : USERS_ENDPOINT;

  return callBearerBackend(url, "GET", session.token);
}

// POST /api/users  { first_name, second_name, password, role }
export async function POST(req: NextRequest) {
  const session = await getRequestSession(req);

  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  if (!canManageUsers(session.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  let body: {
    first_name?: unknown;
    second_name?: unknown;
    password?: unknown;
    role?: unknown;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { first_name, second_name, password, role } = body;

  if (
    typeof first_name !== "string" ||
    typeof second_name !== "string" ||
    typeof password !== "string" ||
    typeof role !== "string" ||
    !first_name.trim() ||
    !second_name.trim()
  ) {
    return NextResponse.json(
      { error: "First name, second name, password and role are required." },
      { status: 400 }
    );
  }

  if (first_name.trim().length > 80 || second_name.trim().length > 80) {
    return NextResponse.json(
      { error: "Names may be at most 80 characters." },
      { status: 422 }
    );
  }

  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { error: "Password must be 8 to 128 characters." },
      { status: 422 }
    );
  }

  if (!creatableRoles(session.role).includes(role as UserRole)) {
    return NextResponse.json(
      { error: "Your role may not create this user." },
      { status: 403 }
    );
  }

  return callBearerBackend(USERS_ENDPOINT, "POST", session.token, {
    first_name: first_name.trim(),
    second_name: second_name.trim(),
    password,
    role,
  });
}