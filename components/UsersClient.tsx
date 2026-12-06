"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { BackendUser, UserRole } from "@/lib/auth/types";
import {
  ALL_ROLES,
  ROLE_LABEL,
  canDeleteRole,
  creatableRoles,
  normalizeRole,
} from "@/lib/auth/permissions";
import { ApiError, readApiError } from "@/lib/apiError";

const PAGE_LIMIT = 50;

interface UsersPage {
  items: BackendUser[];
  next_cursor: string | null;
}

function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function UsersClient({
  currentUserId,
  currentRole,
}: {
  currentUserId: string;
  currentRole: UserRole;
}) {
  const router = useRouter();

  const createRoles = creatableRoles(currentRole);

  const [users, setUsers] = useState<BackendUser[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [firstName, setFirstName] = useState("");
  const [secondName, setSecondName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>(createRoles[0] ?? "agent");
  const [creating, setCreating] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);

  const requestRef = useRef(0);

  // The session ended: go to the login page.
  function handleError(err: unknown, fallback: string) {
    if (err instanceof ApiError && err.status === 401) {
      router.push("/login");
      router.refresh();
      return;
    }

    console.error(err);
    setError(err instanceof Error ? err.message : fallback);
  }

  async function fetchPage(cursor: string | null): Promise<UsersPage> {
    const params = new URLSearchParams({ limit: String(PAGE_LIMIT) });
    if (roleFilter) params.set("role", roleFilter);
    if (cursor) params.set("cursor", cursor);

    const res = await fetch(`/api/users?${params.toString()}`, {
      cache: "no-store",
    });

    if (!res.ok) throw await readApiError(res);

    return (await res.json()) as UsersPage;
  }

  async function loadFirstPage() {
    const requestId = ++requestRef.current;

    setLoading(true);
    setError(null);

    try {
      const data = await fetchPage(null);
      if (requestId !== requestRef.current) return;

      setUsers(data.items);
      setNextCursor(data.next_cursor);
    } catch (err) {
      if (requestId !== requestRef.current) return;
      handleError(err, "Failed to load users.");
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }

  async function loadMore() {
    if (!nextCursor || loadingMore) return;

    const requestId = requestRef.current;

    setLoadingMore(true);
    setError(null);

    try {
      const data = await fetchPage(nextCursor);
      if (requestId !== requestRef.current) return;

      setUsers((prev) => {
        const seen = new Set(prev.map((u) => u.id));
        return [...prev, ...data.items.filter((u) => !seen.has(u.id))];
      });
      setNextCursor(data.next_cursor);
    } catch (err) {
      // An invalid cursor: start again from page 1.
      if (err instanceof ApiError && err.status === 400) {
        void loadFirstPage();
        return;
      }
      handleError(err, "Failed to load more users.");
    } finally {
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    void loadFirstPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleFilter]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (password.length < 8 || password.length > 128) {
      setError("Password must be 8 to 128 characters.");
      return;
    }

    setCreating(true);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: firstName,
          second_name: secondName,
          password,
          role,
        }),
      });

      if (!res.ok) throw await readApiError(res);

      setFirstName("");
      setSecondName("");
      setPassword("");
      setNotice("User created.");
      await loadFirstPage();
    } catch (err) {
      handleError(err, "Failed to create the user.");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(user: BackendUser, purge: boolean) {
    const name = `${user.first_name} ${user.second_name}`.trim();

    const message = purge
      ? `PERMANENTLY delete ${name}?\n\nThis removes the user, sessions, chats, messages and logs. It cannot be undone.`
      : `Delete ${name}?\n\nThey will not be able to log in and their chats are hidden. Messages and logs are kept.`;

    if (!confirm(message)) return;

    setBusyId(user.id);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch(
        `/api/users/${encodeURIComponent(user.id)}${purge ? "?purge=true" : ""}`,
        { method: "DELETE" }
      );

      if (!res.ok) throw await readApiError(res);

      setNotice(purge ? "User permanently deleted." : "User deleted.");
      await loadFirstPage();
    } catch (err) {
      handleError(err, "Failed to delete the user.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <h1 className="mb-1 text-xl font-semibold text-textPrimary">Users</h1>
      <p className="mb-6 text-sm text-textMuted">
        Create and remove accounts. Users log in with their first and second
        name.
      </p>

      <form
        onSubmit={handleCreate}
        className="mb-8 grid grid-cols-1 gap-3 rounded-2xl border border-border bg-panel p-4 sm:grid-cols-2"
      >
        <div>
          <label className="mb-1 block text-xs text-textMuted">
            First name
          </label>
          <input
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
            maxLength={80}
            dir="auto"
            className="w-full rounded-lg border border-border bg-panelAlt px-3 py-2 text-sm text-textPrimary outline-none focus:border-accent"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-textMuted">
            Second name
          </label>
          <input
            value={secondName}
            onChange={(e) => setSecondName(e.target.value)}
            required
            maxLength={80}
            dir="auto"
            className="w-full rounded-lg border border-border bg-panelAlt px-3 py-2 text-sm text-textPrimary outline-none focus:border-accent"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-textMuted">
            Password (8–128 characters)
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
            className="w-full rounded-lg border border-border bg-panelAlt px-3 py-2 text-sm text-textPrimary outline-none focus:border-accent"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-textMuted">Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="w-full rounded-lg border border-border bg-panelAlt px-3 py-2 text-sm text-textPrimary outline-none focus:border-accent"
          >
            {createRoles.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={creating}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accentHover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {creating ? "Creating..." : "Create user"}
          </button>
        </div>
      </form>

      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label className="text-xs text-textMuted">Role</label>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-lg border border-border bg-panelAlt px-3 py-1.5 text-sm text-textPrimary outline-none focus:border-accent"
          >
            <option value="">All roles</option>
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </div>

        <p className="text-xs text-textMuted">
          {users.length.toLocaleString("en-US")} shown
        </p>
      </div>

      {notice && (
        <div className="mb-4 rounded-lg border border-border bg-panel px-4 py-3 text-sm text-textMuted">
          {notice}
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-textMuted">Loading users...</p>
      ) : users.length === 0 ? (
        <p className="text-sm text-textMuted">No users found.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-panelAlt text-textMuted">
              <tr>
                <th className="px-4 py-2 font-medium">ID</th>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Role</th>
                <th className="px-4 py-2 font-medium">Last login</th>
                <th className="px-4 py-2 font-medium">Created</th>
                <th className="px-4 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const userRole = normalizeRole(user.role);
                const isSelf = user.id === currentUserId;
                const canDelete =
                  !isSelf && canDeleteRole(currentRole, userRole);

                return (
                  <tr key={user.id} className="border-t border-border">
                    <td className="px-4 py-2 text-textMuted">{user.id}</td>
                    <td
                      dir="auto"
                      style={{ textAlign: "start" }}
                      className="px-4 py-2 text-textPrimary"
                    >
                      {user.first_name} {user.second_name}
                      {isSelf && (
                        <span className="ms-2 text-xs text-textMuted">
                          (you)
                        </span>
                      )}
                      {user.must_change_password && (
                        <span className="ms-2 rounded-full border border-yellow-500/30 bg-yellow-500/10 px-2 py-0.5 text-xs text-yellow-300">
                          must change password
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-textMuted">
                      {ROLE_LABEL[userRole]}
                    </td>
                    <td className="px-4 py-2 text-textMuted">
                      {formatDateTime(user.last_login_at)}
                    </td>
                    <td className="px-4 py-2 text-textMuted">
                      {formatDateTime(user.created_at)}
                    </td>
                    <td className="px-4 py-2">
                      {canDelete ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleDelete(user, false)}
                            disabled={busyId === user.id}
                            className="rounded-lg border border-red-500/40 px-2.5 py-1 text-xs text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(user, true)}
                            disabled={busyId === user.id}
                            className="rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-xs text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                          >
                            Delete permanently
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-textMuted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {nextCursor && !loading && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => void loadMore()}
            disabled={loadingMore}
            className="rounded-lg border border-border bg-panel px-4 py-2 text-sm text-textPrimary transition-colors hover:bg-panelAlt disabled:opacity-50"
          >
            {loadingMore ? "Loading..." : "Load more"}
          </button>
        </div>
      )}
    </div>
  );
}