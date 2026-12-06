import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifySession, SESSION_COOKIE_NAME } from "@/lib/auth/jwt";
import type { SessionPayload, UserRole } from "@/lib/auth/types";

interface PageSessionOptions {
  // Roles allowed on the page. Others are sent to the chat.
  allow?: (role: UserRole) => boolean;
  // Only the change-password page sets this.
  allowMustChangePassword?: boolean;
}

// For server pages: returns the session or redirects.
export async function requirePageSession(
  options: PageSessionOptions = {}
): Promise<SessionPayload> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySession(token) : null;

  if (!session) {
    redirect("/login");
  }

  if (session.must_change_password && !options.allowMustChangePassword) {
    redirect("/change-password");
  }

  if (options.allow && !options.allow(session.role)) {
    redirect("/");
  }

  return session;
}