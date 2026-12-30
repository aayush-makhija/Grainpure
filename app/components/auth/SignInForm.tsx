"use client";

import { signIn } from "next-auth/react";
import { FormEvent, useState } from "react";

export function SignInForm() {
  const [status, setStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setStatus("Signing you in…");

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (!result?.ok || result.error) {
      setStatus(
        "Sign-in rejected. Check your email and password, or confirm that the account is active.",
      );
      setSubmitting(false);
      return;
    }

    // Auth.js' callback URL is the sign-in page by default, so resolve the
    // role destination from the newly issued session before navigating.
    const response = await fetch("/api/auth/session", { cache: "no-store" });
    const session = await response.json();
    const role = session?.user?.role;
    const destination = role === "SYSTEM_ADMIN" ? "/system-admin" : role === "ADMIN" ? "/admin" : role === "BROKER" ? "/broker" : "/warehouse";
    window.location.assign(destination);
  }

  return (
    <form onSubmit={submit} className="mt-8 grid gap-5 text-left">
      <div className="grid gap-2">
        <label className="text-sm font-semibold text-[#28231f]" htmlFor="email">
          Email address
        </label>
        <div className="relative">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
          >
            <path
              fill="currentColor"
              d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 4-8 5-8-5V6l8 5 8-5v2Z"
            />
          </svg>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@grainpure.com"
            required
            className="h-12 w-full rounded-xl border border-[#b7773e]/20 bg-[#f8f5ed] pl-11 pr-4 text-sm text-[#28231f] outline-none transition placeholder:text-[#81796d] hover:border-[#b7773e]/35 focus:border-[#147543] focus:bg-white focus:ring-4 focus:ring-[#147543]/10"
          />
        </div>
      </div>

      <div className="grid gap-2">
        <label className="text-sm font-semibold text-[#28231f]" htmlFor="password">
          Password
        </label>
        <div className="relative">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
          >
            <path
              fill="currentColor"
              d="M17 8h-1V6a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v10h14V10a2 2 0 0 0-2-2Zm-7-2a2 2 0 0 1 4 0v2h-4V6Zm7 12H7v-8h10v8Z"
            />
          </svg>
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            minLength={12}
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            className="h-12 w-full rounded-xl border border-[#b7773e]/20 bg-[#f8f5ed] pl-11 pr-12 text-sm text-[#28231f] outline-none transition placeholder:text-[#81796d] hover:border-[#b7773e]/35 focus:border-[#147543] focus:bg-white focus:ring-4 focus:ring-[#147543]/10"
          />
          <button
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((visible) => !visible)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#81796d] hover:text-[#28231f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#147543]"
          >
            {showPassword ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
                <path
                  fill="currentColor"
                  d="M2.1 3.5 3.5 2.1l18.4 18.4-1.4 1.4-3.1-3.1A11.8 11.8 0 0 1 12 20c-5.5 0-9.2-4.6-10.4-6.2a2.3 2.3 0 0 1 0-2.1A15 15 0 0 1 5.2 8.1L2.1 3.5ZM7 10a5 5 0 0 0 6.9 6.9l-1.5-1.5a3 3 0 0 1-4-4L7 10Zm5-6c5.5 0 9.2 4.6 10.4 6.2a2.3 2.3 0 0 1 0 2.1 13.5 13.5 0 0 1-2.5 3l-1.5-1.5c1.1-.9 2-1.9 2.6-2.6a.2.2 0 0 0 0-.3C19.7 9.6 16.5 6 12 6c-.7 0-1.4.1-2.1.3L8.4 4.8A11.7 11.7 0 0 1 12 4Z"
                />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
                <path
                  fill="currentColor"
                  d="M12 4c5.5 0 9.2 4.6 10.4 6.2a2.3 2.3 0 0 1 0 2.1C21.2 13.9 17.5 20 12 20S2.8 13.9 1.6 12.3a2.3 2.3 0 0 1 0-2.1C2.8 8.6 6.5 4 12 4Zm0 14c3.5 0 6.4-3.1 7.9-5.2a.2.2 0 0 0 0-.3C18.4 10.4 15.5 6 12 6S5.6 10.4 4.1 12.5a.2.2 0 0 0 0 .3C5.6 14.9 8.5 18 12 18Zm0-10a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="mt-1 h-12 rounded-xl bg-[#147543] px-4 font-semibold text-white shadow-lg shadow-[#147543]/20 transition hover:bg-[#0f5d35] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#147543]"
      >
        {submitting ? "Signing in…" : "Sign in"}
      </button>

      {status && (
        <p
          role="status"
          className="rounded-lg border border-[#bd2027]/25 bg-[#bd2027]/8 px-3 py-3 text-center text-sm font-semibold text-[#962229]"
        >
          {status}
        </p>
      )}
    </form>
  );
}
