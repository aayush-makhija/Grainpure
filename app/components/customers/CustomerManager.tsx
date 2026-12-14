"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type Customer = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  isSelfCustomer: boolean;
  active: boolean;
};

export function CustomerManager() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  async function load() {
    setLoading(true);
    const response = await fetch("/api/customers", { cache: "no-store" });
    const body = await response.json();
    if (!response.ok) setError(body.error?.message ?? "Customers could not be loaded");
    else setCustomers(body.customers ?? []);
    setLoading(false);
  }

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/customers", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) setError(body.error?.message ?? "Customers could not be loaded");
        else setCustomers(body.customers ?? []);
        setLoading(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Customers could not be loaded");
        setLoading(false);
      });
    return () => controller.abort();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email") || undefined,
          phone: form.get("phone") || undefined,
          billingAddress: form.get("billingAddress") || undefined,
          deliveryAddress: form.get("deliveryAddress") || undefined,
          isSelfCustomer: form.get("isSelfCustomer") === "on",
        }),
      });
      const body = await response.json();
      if (!response.ok) setError(body.error?.message ?? "Customer could not be created");
      else {
        formElement.reset();
        await load();
      }
    } catch {
      setError("Customer could not be created. Check your connection and try again.");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <section className="grid items-start gap-8 lg:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.2fr)]">
      <form onSubmit={submit} className="h-fit rounded-lg border border-[#dce5df] bg-white p-5">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#176b47]">
          Customer book
        </p>
        <h2 className="mt-1 text-xl font-bold text-[#1f2c25]">Add customer</h2>
        <div className="mt-5 grid gap-4">
          <label className="grid gap-1.5 text-sm font-medium text-[#48564e]">
            Name
            <input name="name" required className="w-full px-3 py-2.5" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-[#48564e]">
            Email
            <input name="email" type="email" className="w-full px-3 py-2.5" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-[#48564e]">
            Phone
            <input name="phone" className="w-full px-3 py-2.5" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-[#48564e]">
            Billing address
            <textarea name="billingAddress" rows={2} className="w-full resize-y px-3 py-2.5" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-[#48564e]">
            Delivery address
            <textarea name="deliveryAddress" rows={2} className="w-full resize-y px-3 py-2.5" />
          </label>
          <label className="flex items-center gap-2 text-sm text-[#48564e]">
            <input name="isSelfCustomer" type="checkbox" /> Separate self-customer
          </label>
          <button
            disabled={isSubmitting}
            className="mt-1 cursor-pointer rounded-md bg-[#176b47] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#105536] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47] disabled:cursor-wait disabled:opacity-60"
          >
            {isSubmitting ? "Saving…" : "Save customer"}
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-3 text-sm text-[#bd2027]">
            {error}
          </p>
        )}
      </form>
      <div>
        <div className="flex items-end justify-between gap-3 border-b border-[#dce5df] pb-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#176b47]">
              Directory
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#1f2c25]">Your customers</h2>
          </div>
          {!loading && (
            <span className="text-sm font-medium text-[#65736b]">{customers.length} active</span>
          )}
        </div>
        {loading ? (
          <div
            aria-label="Loading customers"
            aria-busy="true"
            className="divide-y divide-[#e7ede9]"
          >
            {[0, 1, 2].map((row) => (
              <div key={row} className="space-y-2 py-4">
                <span className="block h-4 w-40 animate-pulse rounded bg-[#e5ece7]" />
                <span className="block h-3 w-56 animate-pulse rounded bg-[#e5ece7]" />
              </div>
            ))}
          </div>
        ) : customers.length === 0 ? (
          <p className="border-b border-[#e7ede9] py-8 text-sm text-[#65736b]">No customers yet.</p>
        ) : (
          <div className="divide-y divide-[#e7ede9] border-b border-[#e7ede9]">
            {customers.map((customer) => (
              <article
                key={customer.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4"
              >
                <div>
                  <p className="font-semibold text-[#1f2c25]">{customer.name}</p>
                  <p className="mt-0.5 text-sm text-[#65736b]">
                    {customer.email || customer.phone || "No contact details"}
                  </p>
                </div>
                {customer.isSelfCustomer && (
                  <span className="inline-flex rounded bg-[#f4eedf] px-2 py-1 text-xs font-bold text-[#775a24]">
                    Self-customer
                  </span>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
