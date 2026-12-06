import { NextRequest, NextResponse } from "next/server";
import { bearerFetch, errorResponse } from "@/lib/usersProxy";
import {
  signSession,
  resolveExpirySeconds,
  sessionCookieOptions,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/jwt";
import { getRequestSession } from "@/lib/auth/guard";
import { USERS_ENDPOINT } from "@/lib/backendConfig";

// POST /api/auth/change-password  { old_password, new_password }
// Changes the logged-in user's own password.
export async function POST(req: NextRequest) {
  const session = await getRequestSession(req);

  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  let body: { old_password?: unknown; new_password?: unknown };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { old_password, new_password } = body;

  if (typeof old_password !== "string" || !old_password) {
    return NextResponse.json(
      { error: "Enter your current password." },
      { status: 400 }
    );
  }

  if (
    typeof new_password !== "string" ||
    new_password.length < 8 ||
    new_password.length > 128
  ) {
    return NextResponse.json(
      { error: "New password must be 8 to 128 characters." },
      { status: 422 }
    );
  }

  if (new_password === old_password) {
    return NextResponse.json(
      { error: "New password must be different from the old one." },
      { status: 422 }
    );
  }

  try {
    const result = await bearerFetch(
      `${USERS_ENDPOINT}/${encodeURIComponent(session.user_id)}/password`,
      "PATCH",
      session.token,
      { old_password, new_password }
    );

    if (result.status !== 200) {
      // A wrong old password is a 401 too; only a token problem ends the session.
      return errorResponse(result);
    }

    // The password is changed: keep the same token, but must_change_password
    // is now false.
    const expSeconds = resolveExpirySeconds(
      typeof session.exp === "number" ? session.exp * 1000 : undefined
    );

    const cookie = await signSession(
      { ...session, must_change_password: false },
      expSeconds * 1000
    );

    const response = NextResponse.json({
      success: true,
      other_sessions_revoked: result.data?.other_sessions_revoked ?? 0,
    });

    response.cookies.set(
      SESSION_COOKIE_NAME,
      cookie,
      sessionCookieOptions(expSeconds)
    );

    return response;
  } catch (err) {
    console.error("[/api/auth/change-password] backend call failed:", err);
    return NextResponse.json(
      { error: "Failed to reach the user service." },
      { status: 502 }
    );
  }
}

