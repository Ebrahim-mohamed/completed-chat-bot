export type UserRole = "admin" | "it" | "quality" | "supervisor" | "agent";

// A user as the backend returns it.
export interface BackendUser {
  id: string;
  first_name: string;
  second_name: string;
  role: string;
  is_active: boolean;
  must_change_password: boolean;
  created_at: string;
  last_login_at: string | null;
}

// POST /api/auth/login (200)
export interface BackendLoginResponse {
  token: string;
  token_type: string;
  expires_at: string;
  must_change_password: boolean;
  user: BackendUser;
}

// What is kept in the session cookie (signed, httpOnly).
export interface SessionPayload {
  sub: string;
  // The backend user id, a string such as "1". Sent as user_id / X-User-Id.
  user_id: string;
  first_name: string;
  second_name: string;
  // first_name + second_name, for display.
  name: string;
  role: UserRole;
  // The backend's bearer token. Never sent to the browser.
  token: string;
  must_change_password: boolean;
  exp?: number;
}