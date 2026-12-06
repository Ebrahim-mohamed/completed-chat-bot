import { NextRequest, NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth/guard";
import { canManageUsers } from "@/lib/auth/permissions";
import { USERS_ENDPOINT } from "@/lib/backendConfig";
import { callBearerBackend } from "@/lib/usersProxy";

export const dynamic = "force-dynamic";

const ID_PATTERN = /^[0-9A-Za-z_-]{1,64}$/;

interface RouteContext {
  params: Promise<{ id: string }> | { id: string };
}

// DELETE /api/users/{id}            -> soft delete (204)
// DELETE /api/users/{id}?purge=true -> permanent delete (204)
export async function DELETE(req: NextRequest, context: RouteContext) {
  const session = await getRequestSession(req);

  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  if (!canManageUsers(session.role)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { id } = await context.params;

  if (!ID_PATTERN.test(id)) {
    return NextResponse.json({ error: "Invalid user id." }, { status: 400 });
  }

  const purge = req.nextUrl.searchParams.get("purge") === "true";
  const url = `${USERS_ENDPOINT}/${encodeURIComponent(id)}${
    purge ? "?purge=true" : ""
  }`;

  return callBearerBackend(url, "DELETE", session.token);
}