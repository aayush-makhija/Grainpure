"use client";

import { FormEvent, useEffect, useState } from "react";

type Invitation = {
  id: string;
  email: string;
  role: "BROKER" | "WAREHOUSE_SUPERVISOR";
  status: "PENDING" | "USED" | "REVOKED" | "EXPIRED";
  expiresAt: string;
  createdAt: string;
};

export function InvitationManager() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"BROKER" | "WAREHOUSE_SUPERVISOR">("BROKER");
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [status, setStatus] = useState("");
  const [activationUrl, setActivationUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function loadInvitations() {
    const response = await fetch("/api/admin/invitations", { cache: "no-store" });
    const result = await response.json();
    if (response.ok) setInvitations(result.invitations ?? []);
  }

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/admin/invitations", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (response.ok) setInvitations(result.invitations ?? []);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  async function createInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setStatus("Creating invitation…");
    setActivationUrl("");

    const response = await fetch("/api/admin/invitations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role }),
    });
    const result = await response.json();

    if (!response.ok) {
      setStatus(result.error?.message ?? "Invitation could not be created.");
      setSubmitting(false);
      return;
    }

    setActivationUrl(result.activationUrl);
    setStatus("Invitation created. Share the secure activation link with the invitee.");
    setEmail("");
    setSubmitting(false);
    await loadInvitations();
  }

  async function revokeInvitation(id: string) {
    setStatus("Revoking invitation…");
    const response = await fetch(`/api/admin/invitations/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revoke" }),
    });
    const result = await response.json();
    if (!response.ok) {
      setStatus(result.error?.message ?? "Invitation could not be revoked.");
      return;
    }
    setStatus("Invitation revoked.");
    await loadInvitations();
  }

  return (
    <div className="grid gap-5">
      <section className="rounded-2xl border border-[#b7773e]/15 bg-white p-5 shadow-[0_18px_45px_-30px_rgba(92,54,28,0.35)] sm:p-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#147543]">Onboarding</p>
          <h2 className="mt-1 text-xl font-bold">Create an invitation</h2>
          <p className="mt-2 text-sm leading-6 text-[#81796d]">
            The link remains valid for seven days and can be used once.
          </p>
        </div>

        <form
          onSubmit={createInvitation}
          className="mt-5 grid gap-4 sm:grid-cols-[1fr_220px_auto] sm:items-end"
        >
          <label className="grid gap-2 text-sm font-semibold text-[#28231f]">
            Email address
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="broker@company.com"
              required
              className="h-11 rounded-xl border border-[#b7773e]/20 bg-[#f8f5ed] px-3 font-normal outline-none transition focus:border-[#147543] focus:bg-white focus:ring-4 focus:ring-[#147543]/10"
            />
          </label>

          <label className="grid gap-2 text-sm font-semibold text-[#28231f]">
            Role
            <select
              value={role}
              onChange={(event) => setRole(event.target.value as "BROKER" | "WAREHOUSE_SUPERVISOR")}
              className="h-11 rounded-xl border border-[#b7773e]/20 bg-[#f8f5ed] px-3 font-normal outline-none transition focus:border-[#147543] focus:bg-white focus:ring-4 focus:ring-[#147543]/10"
            >
              <option value="BROKER">Broker</option>
              <option value="WAREHOUSE_SUPERVISOR">Warehouse Supervisor</option>
            </select>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="h-11 rounded-xl bg-[#147543] px-5 font-bold text-white shadow-lg shadow-[#147543]/15 transition hover:bg-[#0f5d35] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? "Creating…" : "Create invitation"}
          </button>
        </form>

        {activationUrl && (
          <div className="mt-5 rounded-xl border border-[#d6a45d]/35 bg-[#d6a45d]/10 p-4">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#a86b38]">
              One-time activation link
            </p>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row">
              <code className="min-w-0 flex-1 break-all rounded-lg bg-white px-3 py-2 text-sm text-[#28231f]">
                {activationUrl}
              </code>
              <button
                type="button"
                onClick={() => void navigator.clipboard.writeText(activationUrl)}
                className="h-10 rounded-lg border border-[#b7773e]/20 bg-white px-4 text-sm font-bold text-[#28231f]"
              >
                Copy
              </button>
            </div>
          </div>
        )}

        {status && (
          <p role="status" className="mt-4 text-sm font-medium text-[#665f55]">
            {status}
          </p>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#b7773e]/15 bg-white shadow-[0_18px_45px_-30px_rgba(92,54,28,0.35)]">
        <div className="border-b border-[#b7773e]/10 px-5 py-4 sm:px-6">
          <h2 className="font-bold">Recent invitations</h2>
        </div>
        {invitations.length === 0 ? (
          <p className="px-5 py-8 text-sm text-[#81796d] sm:px-6">
            No invitations have been created.
          </p>
        ) : (
          <div className="divide-y divide-[#b7773e]/10">
            {invitations.map((invitation) => (
              <div
                key={invitation.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div>
                  <p className="font-semibold text-[#28231f]">{invitation.email}</p>
                  <p className="mt-1 text-xs text-[#81796d]">
                    {invitation.role.replace("_", " ")} · Expires{" "}
                    {new Date(invitation.expiresAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${invitation.status === "PENDING" ? "bg-[#d6a45d]/20 text-[#a86b38]" : invitation.status === "USED" ? "bg-[#147543]/10 text-[#147543]" : "bg-[#bd2027]/10 text-[#bd2027]"}`}
                  >
                    {invitation.status}
                  </span>
                  {invitation.status === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => void revokeInvitation(invitation.id)}
                      className="text-sm font-bold text-[#bd2027] hover:underline"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
