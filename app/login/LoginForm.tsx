"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [firstName, setFirstName] = useState("");
  const [secondName, setSecondName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: firstName,
          second_name: secondName,
          password,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error ?? "Invalid name or password.");
      }

      const data = await res.json();

      // Only follow a path on this site.
      const requested = searchParams.get("next") || "/";
      const next =
        requested.startsWith("/") && !requested.startsWith("//")
          ? requested
          : "/";

      router.push(data?.must_change_password ? "/change-password" : next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-border bg-panel p-6"
      >
        <h1 className="mb-1 text-lg font-semibold text-textPrimary">
          Sign in
        </h1>
        <p className="mb-6 text-sm text-textMuted">
          Use your account to continue.
        </p>

        <label className="mb-1 block text-sm text-textMuted">First name</label>
        <input
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          autoFocus
          autoComplete="given-name"
          dir="auto"
          className="mb-4 w-full rounded-lg border border-border bg-panelAlt px-3 py-2 text-sm text-textPrimary outline-none focus:border-accent"
        />

        <label className="mb-1 block text-sm text-textMuted">
          Second name
        </label>
        <input
          value={secondName}
          onChange={(e) => setSecondName(e.target.value)}
          autoComplete="family-name"
          dir="auto"
          className="mb-4 w-full rounded-lg border border-border bg-panelAlt px-3 py-2 text-sm text-textPrimary outline-none focus:border-accent"
        />

        <label className="mb-1 block text-sm text-textMuted">Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          className="mb-4 w-full rounded-lg border border-border bg-panelAlt px-3 py-2 text-sm text-textPrimary outline-none focus:border-accent"
        />

        {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={
            loading || !firstName.trim() || !secondName.trim() || !password
          }
          className="w-full rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-accentHover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}