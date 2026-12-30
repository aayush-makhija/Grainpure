"use client";

import { useState } from "react";

type AdminCustomer = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  billingAddress: string | null;
  deliveryAddress: string | null;
  active: boolean;
};

type CustomerForm = Record<
  "name" | "email" | "phone" | "billingAddress" | "deliveryAddress",
  string
>;

function toForm(customer: AdminCustomer): CustomerForm {
  return {
    name: customer.name,
    email: customer.email ?? "",
    phone: customer.phone ?? "",
    billingAddress: customer.billingAddress ?? "",
    deliveryAddress: customer.deliveryAddress ?? "",
  };
}

export function AdminCustomerManager({ initialCustomers }: { initialCustomers: AdminCustomer[] }) {
  const [customers, setCustomers] = useState(initialCustomers);
  const [forms, setForms] = useState<Record<string, CustomerForm>>(() =>
    Object.fromEntries(initialCustomers.map((customer) => [customer.id, toForm(customer)])),
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  function updateForm(id: string, field: keyof CustomerForm, value: string) {
    setForms((current) => ({ ...current, [id]: { ...current[id], [field]: value } }));
  }

  async function save(customer: AdminCustomer) {
    setBusyId(customer.id);
    setStatus("");
    const form = forms[customer.id];
    const response = await fetch(`/api/admin/customers/${customer.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        email: form.email || undefined,
        phone: form.phone || undefined,
        billingAddress: form.billingAddress || undefined,
        deliveryAddress: form.deliveryAddress || undefined,
      }),
    });
    const result = await response.json();
    if (!response.ok) {
      setStatus(result.error?.message ?? "Customer details could not be saved.");
    } else {
      setCustomers((current) =>
        current.map((item) => (item.id === customer.id ? result.customer : item)),
      );
      setStatus(`${form.name} was updated.`);
    }
    setBusyId(null);
  }

  async function setActive(customer: AdminCustomer) {
    setBusyId(customer.id);
    setStatus("");
    const response = await fetch(`/api/admin/customers/${customer.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !customer.active }),
    });
    const result = await response.json();
    if (!response.ok) {
      setStatus(result.error?.message ?? "Customer status could not be changed.");
    } else {
      setCustomers((current) =>
        current.map((item) => (item.id === customer.id ? result.customer : item)),
      );
      setStatus(`${customer.name} is now ${result.customer.active ? "active" : "inactive"}.`);
    }
    setBusyId(null);
  }

  if (customers.length === 0) {
    return (
      <section className="rounded-2xl border border-[#dce5df] bg-white p-6 text-sm text-[#65736b] shadow-sm">
        No customer records have been created.
      </section>
    );
  }

  return (
    <section className="grid gap-5">
      {customers.map((customer) => {
        const form = forms[customer.id];
        const busy = busyId === customer.id;
        return (
          <article
            key={customer.id}
            className="rounded-2xl border border-[#dce5df] bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-lg font-bold text-[#1f2c25]">{customer.name}</h3>
                <span
                  className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-bold ${customer.active ? "bg-[#e7f4ec] text-[#176b47]" : "bg-[#f5e8e8] text-[#a33a3a]"}`}
                >
                  {customer.active ? "ACTIVE" : "INACTIVE"}
                </span>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void setActive(customer)}
                className="rounded-md border border-[#dce5df] px-3 py-2 text-sm font-bold text-[#176b47] disabled:opacity-60"
              >
                {customer.active ? "Deactivate" : "Activate"}
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ["name", "Name"],
                  ["email", "Email"],
                  ["phone", "Phone"],
                  ["billingAddress", "Billing address"],
                  ["deliveryAddress", "Delivery address"],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className={field.includes("Address") ? "sm:col-span-2" : ""}>
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#65736b]">
                    {label}
                  </span>
                  <input
                    value={form[field]}
                    onChange={(event) => updateForm(customer.id, field, event.target.value)}
                    type={field === "email" ? "email" : "text"}
                    required={field === "name"}
                    className="w-full rounded-md border border-[#dce5df] px-3 py-2 text-sm text-[#1f2c25] outline-none focus:border-[#176b47]"
                  />
                </label>
              ))}
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void save(customer)}
              className="mt-5 rounded-md bg-[#176b47] px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save details"}
            </button>
          </article>
        );
      })}
      {status && (
        <p role="status" className="text-sm font-semibold text-[#176b47]">
          {status}
        </p>
      )}
    </section>
  );
}
