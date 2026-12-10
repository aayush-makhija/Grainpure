"use client";

import { FormEvent, useState } from "react";

export function ActivationForm({ initialToken = "" }: { initialToken?: string }) {
  const [status, setStatus] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("Activating account…");
    const data = new FormData(event.currentTarget);
    const response = await fetch(`/api/auth/invitations/current/activate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: data.get("token"),
        name: data.get("name"),
        password: data.get("password"),
      }),
    });
    const result = await response.json();
    setStatus(
      response.ok
        ? "Account activated. You can now sign in."
        : (result.error?.message ?? "Activation failed."),
    );
  }

  return (
    <form onSubmit={submit} className="mt-5 grid gap-4">
      <label className="grid gap-1 text-sm font-medium">
        Activation token
        <input
          name="token"
          required
          className="rounded-md border border-slate-300 px-3 py-2"
          defaultValue={initialToken}
        />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Full name
        <input name="name" required className="rounded-md border border-slate-300 px-3 py-2" />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Password
        <input
          name="password"
          type="password"
          minLength={12}
          required
          className="rounded-md border border-slate-300 px-3 py-2"
        />
      </label>
      <button
        type="submit"
        className="rounded-md bg-emerald-700 px-4 py-2 font-semibold text-white"
      >
        Activate account
      </button>
      {status && (
        <p role="status" className="text-sm text-slate-700">
          {status}
        </p>
      )}
    </form>
  );
}
