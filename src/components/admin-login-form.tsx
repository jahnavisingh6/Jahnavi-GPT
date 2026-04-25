"use client";

import { useState, useTransition } from "react";

export function AdminLoginForm() {
  const [secret, setSecret] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  async function login() {
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ secret }),
      });

      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(data.error || "Login failed.");
      }

      window.location.reload();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Login failed.");
    }
  }

  return (
    <div className="glass-panel rounded-[32px] p-6 sm:p-8">
      <p className="kicker">
        Private editor
      </p>
      <h2 className="mt-3 text-3xl font-semibold text-[var(--ink)]">
        Unlock Jahnavi Bot&apos;s notebook
      </h2>
      <p className="mt-3 max-w-xl text-sm leading-7 text-[var(--muted)]">
        This area is for updating what the bot can know and checking which visitor
        questions need better answers.
      </p>

      <div className="mt-6 space-y-4">
        <label className="block">
          <span className="kicker mb-2 block">
            Admin secret
          </span>
          <input
            type="password"
            value={secret}
            onChange={(event) => setSecret(event.target.value)}
            className="input-field w-full rounded-[20px] px-4 py-3 text-sm"
          />
        </label>
        {error ? (
          <p className="alert-panel rounded-2xl px-4 py-3 text-sm">
            {error}
          </p>
        ) : null}
        <button
          type="button"
          onClick={() => startTransition(() => void login())}
          disabled={isPending}
          className="primary-button rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-60"
        >
          {isPending ? "Checking..." : "Enter admin"}
        </button>
      </div>
    </div>
  );
}
