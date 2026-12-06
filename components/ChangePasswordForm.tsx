"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function ChangePasswordForm({ forced }: { forced: boolean }) {
  const router = useRouter();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(null);

    if (newPassword.length < 8 || newPassword.length > 128) {
      setError("New password must be 8 to 128 characters.");
      return;
    }

    if (newPassword !== confirm) {
      setError("The two new passwords do not match.");
      return;
    }

    if (newPassword === oldPassword) {
      setError("New password must be different from the old one.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          old_password: oldPassword,
          new_password: newPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (res.status === 401 && data?.code === "session_expired") {
          router.push("/login");
          router.refresh();
          return;
        }

        throw new Error(data?.error ?? "Failed to change the password.");
      }

      setOldPassword("");
      setNewPassword("");
      setConfirm("");

      const revoked = Number(data?.other_sessions_revoked ?? 0);
      setDone(
        revoked > 0
          ? `Password changed. ${revoked} other session(s) were logged out.`
          : "Password changed."
      );

      if (forced) {
        router.push("/");
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to change the password."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="mb-1 text-xl font-semibold text-textPrimary">
        Change password
      </h1>
      <p className="mb-6 text-sm text-textMuted">
        {forced
          ? "You must set a new password before you continue."
          : "Choose a new password for your account."}
      </p>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border bg-panel p-5"
      >
        <label className="mb-1 block text-sm text-textMuted">
          Current password
        </label>
        <input
          type="password"
          value={oldPassword}
          onChange={(e) => setOldPassword(e.target.value)}
          autoComplete="current-password"
          required
          className="mb-4 w-full rounded-lg border border-border bg-panelAlt px-3 py-2 text-sm text-textPrimary outline-none focus:border-accent"
        />

        <label className="mb-1 block text-sm text-textMuted">
          New password (8–128 characters)
        </label>
        <input
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          autoComplete="new-password"
          required
          className="mb-4 w-full rounded-lg border border-border bg-panelAlt px-3 py-2 text-sm text-textPrimary outline-none focus:border-accent"
        />

        <label className="mb-1 block text-sm text-textMuted">
          Repeat new password
        </label>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          required
          className="mb-4 w-full rounded-lg border border-border bg-panelAlt px-3 py-2 text-sm text-textPrimary outline-none focus:border-accent"
        />

        {error && <p className="mb-4 text-sm text-red-400">{error}</p>}
        {done && <p className="mb-4 text-sm text-accent">{done}</p>}

        <button
          type="submit"
          disabled={loading || !oldPassword || !newPassword || !confirm}
          className="w-full rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-accentHover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Saving..." : "Change password"}
        </button>
      </form>
    </div>
  );
}