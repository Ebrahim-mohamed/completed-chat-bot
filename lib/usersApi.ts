import { ADMIN_API_KEY, USERS_ENDPOINT } from "@/lib/backendConfig";
import type { BackendUser } from "@/lib/auth/types";

interface UsersPage {
  items: BackendUser[];
  next_cursor: string | null;
}

// All users (server side), page by page. Only admin and it are allowed by the
// backend; others get an error, which the caller handles.
export async function fetchAllUsers(
  token: string,
  maxUsers = 500
): Promise<BackendUser[]> {
  const all: BackendUser[] = [];
  let cursor: string | null = null;

  while (all.length < maxUsers) {
    const params = new URLSearchParams({ limit: "100" });
    if (cursor) params.set("cursor", cursor);

    const res: Response = await fetch(`${USERS_ENDPOINT}?${params.toString()}`, {
      method: "GET",
      headers: {
        "X-Admin-Api-Key": ADMIN_API_KEY,
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      throw new Error(`Users API returned ${res.status}`);
    }

    const data = (await res.json()) as UsersPage;
    all.push(...data.items);

    if (!data.next_cursor) break;
    cursor = data.next_cursor;
  }

  return all;
}