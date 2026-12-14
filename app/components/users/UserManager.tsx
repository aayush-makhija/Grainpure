"use client";

import { useEffect, useState } from "react";

type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role: "BROKER" | "WAREHOUSE_SUPERVISOR";
  active: boolean;
  createdAt: string;
  deactivatedAt: string | null;
};

export function UserManager() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [status, setStatus] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/admin/users", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (response.ok) setUsers(result.users ?? []);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  async function setActive(user: ManagedUser, active: boolean) {
    setStatus(`${active ? "Activating" : "Deactivating"} ${user.name}…`);
    const response = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    });
    const result = await response.json();
    if (!response.ok) {
      setStatus(result.error?.message ?? "Account status could not be changed.");
      return;
    }
    setStatus(`${user.name} is now ${active ? "active" : "deactivated"}.`);
    void fetch("/api/admin/users", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (response.ok) setUsers(result.users ?? []);
      })
      .catch(() => undefined);
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-[#b7773e]/15 bg-white shadow-[0_18px_45px_-30px_rgba(92,54,28,0.35)]">
      <div className="border-b border-[#b7773e]/10 px-5 py-4 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#147543]">
          Managed accounts
        </p>
        <h2 className="mt-1 font-bold">Broker and Warehouse Supervisor accounts</h2>
      </div>

      {users.length === 0 ? (
        <p className="px-5 py-8 text-sm text-[#81796d] sm:px-6">
          No managed accounts have been created.
        </p>
      ) : (
        <div className="divide-y divide-[#b7773e]/10">
          {users.map((user) => (
            <div
              key={user.id}
              className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
            >
              <div>
                <p className="font-semibold text-[#28231f]">{user.name}</p>
                <p className="mt-1 text-xs text-[#81796d]">
                  {user.email} · {user.role.replace("_", " ")}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${user.active ? "bg-[#147543]/10 text-[#147543]" : "bg-[#bd2027]/10 text-[#bd2027]"}`}
                >
                  {user.active ? "ACTIVE" : "DEACTIVATED"}
                </span>
                <button
                  type="button"
                  onClick={() => void setActive(user, !user.active)}
                  className={`rounded-lg border px-3 py-2 text-sm font-bold ${user.active ? "border-[#bd2027]/20 text-[#bd2027] hover:bg-[#bd2027]/5" : "border-[#147543]/20 text-[#147543] hover:bg-[#147543]/5"}`}
                >
                  {user.active ? "Deactivate" : "Activate"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {status && (
        <p
          role="status"
          className="border-t border-[#b7773e]/10 px-5 py-3 text-sm text-[#665f55] sm:px-6"
        >
          {status}
        </p>
      )}
    </section>
  );
}
