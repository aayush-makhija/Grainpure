"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";

type Unit = "KG" | "QUINTAL" | "TONNE" | "BAG" | "PIECE";
type Option = {
  id: string;
  name: string;
  unitPrice?: string;
  unit?: Unit;
  dailyPrices?: Array<{ unit: string; unitPrice: string }>;
};

export function NewOrderForm() {
  const [customers, setCustomers] = useState<Option[]>([]);
  const [products, setProducts] = useState<Option[]>([]);
  const [lines, setLines] = useState([{ productId: "", quantity: "1", unit: "KG" as Unit }]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [createdOrderId, setCreatedOrderId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const submittingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/orders/options", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok)
          throw new Error(body.error?.message ?? "Order options could not be loaded");
        setCustomers(body.customers ?? []);
        setProducts(body.products ?? []);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Order options could not be loaded. Try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingOptions(false);
      });
    return () => controller.abort();
  }, []);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setError("");
    setSuccess("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: form.get("customerId"),
          items: lines.map((line) => ({
            productId: line.productId,
            quantity: Number(line.quantity),
            unit: line.unit,
          })),
        }),
      });
      const body = await response.json();
      if (!response.ok) setError(body.error?.message ?? "Order could not be created");
      else {
        setSuccess(`Draft created${body.order.orderNumber ? `: ${body.order.orderNumber}` : ""}`);
        setCreatedOrderId(body.order.id);
        formElement.reset();
        setLines([{ productId: "", quantity: "1", unit: "KG" }]);
      }
    } catch {
      setError("Order could not be created. Check your connection and try again.");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  const total = lines.reduce((sum, line) => {
    const product = products.find((item) => item.id === line.productId);
    const price = product?.dailyPrices?.find((item) => item.unit === line.unit)?.unitPrice;
    return sum + (price ? Number(price) * Number(line.quantity || 0) : 0);
  }, 0);

  return (
    <form onSubmit={create} className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#dce5df] pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#176b47]">
            Broker workspace
          </p>
          <h2 className="mt-1 text-2xl font-bold text-[#1f2c25]">New order</h2>
        </div>
        <Link
          href="/broker/orders"
          className="rounded-md px-2 py-2 text-sm font-semibold text-[#176b47] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]"
        >
          Back to orders
        </Link>
      </header>

      <section aria-labelledby="customer-heading" className="max-w-2xl">
        <h3 id="customer-heading" className="text-sm font-bold text-[#1f2c25]">
          Customer
        </h3>
        <label className="mt-2 grid gap-1.5 text-sm font-medium text-[#65736b]">
          Choose a customer
          <select
            name="customerId"
            required
            disabled={isLoadingOptions}
            className="w-full px-3 py-2.5 text-[#1f2c25] disabled:cursor-wait disabled:bg-[#f6f9f7]"
          >
            <option value="">{isLoadingOptions ? "Loading customers…" : "Select customer"}</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section aria-labelledby="items-heading">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#dce5df] pb-3">
          <div>
            <h3 id="items-heading" className="text-base font-bold text-[#1f2c25]">
              Products
            </h3>
            <p className="mt-1 text-sm text-[#65736b]">
              Choose products and enter quantities for this order.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#65736b]">
            {lines.length} {lines.length === 1 ? "line" : "lines"}
          </span>
        </div>
        <div className="divide-y divide-[#e7ede9]">
          {lines.map((line, index) => (
            <div
              key={index}
              className="grid min-w-0 grid-cols-2 items-end gap-x-4 gap-y-3 py-4 md:grid-cols-[minmax(0,1fr)_7rem_8.5rem_8.5rem_2.75rem]"
            >
              <label className="col-span-2 grid min-w-0 gap-1.5 text-sm font-medium text-[#65736b] md:col-span-1">
                Product
                <select
                  required
                  disabled={isLoadingOptions}
                  value={line.productId}
                  onChange={(event) =>
                    setLines((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, productId: event.target.value } : item,
                      ),
                    )
                  }
                  className="w-full min-w-0 px-3 py-2.5 text-[#1f2c25] disabled:cursor-wait disabled:bg-[#f6f9f7]"
                >
                  <option value="">
                    {isLoadingOptions ? "Loading products…" : "Select product"}
                  </option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid min-w-0 gap-1.5 text-sm font-medium text-[#65736b]">
                Unit
                <select
                  value={line.unit}
                  onChange={(event) =>
                    setLines((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, unit: event.target.value as Unit } : item,
                      ),
                    )
                  }
                  className="w-full min-w-0 px-3 py-2.5 text-[#1f2c25]"
                >
                  {(["KG", "QUINTAL", "TONNE", "BAG", "PIECE"] as const).map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid min-w-0 gap-1.5 text-sm font-medium text-[#65736b]">
                Quantity
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  value={line.quantity}
                  onChange={(event) =>
                    setLines((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, quantity: event.target.value } : item,
                      ),
                    )
                  }
                  className="w-full min-w-0 px-3 py-2.5 text-[#1f2c25]"
                />
              </label>
              <div className="grid min-w-0 gap-1.5 text-sm">
                <span className="font-medium text-[#65736b]">Unit price</span>
                <span className="truncate py-2.5 font-semibold text-[#1f2c25]">
                  {(() => {
                    const product = products.find((item) => item.id === line.productId);
                    const price = product?.dailyPrices?.find(
                      (item) => item.unit === line.unit,
                    )?.unitPrice;
                    return price ? `₹${Number(price).toFixed(2)} / ${line.unit}` : "—";
                  })()}
                </span>
              </div>
              <div className="grid min-w-0 gap-1.5 text-sm">
                <span className="font-medium text-[#65736b]">Line total</span>
                <span className="truncate py-2.5 font-bold text-[#1f2c25]">
                  {(() => {
                    const product = products.find((item) => item.id === line.productId);
                    const price = product?.dailyPrices?.find(
                      (item) => item.unit === line.unit,
                    )?.unitPrice;
                    return price
                      ? `₹${(Number(price) * Number(line.quantity || 0)).toFixed(2)}`
                      : "—";
                  })()}
                </span>
              </div>
              <button
                type="button"
                aria-label="Remove product"
                onClick={() =>
                  setLines((current) => current.filter((_, itemIndex) => itemIndex !== index))
                }
                className="h-10 w-11 justify-self-end rounded-md border border-[#dce5df] text-sm font-semibold text-[#b43b3b] hover:bg-[#b43b3b]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b43b3b] md:justify-self-center"
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() =>
            setLines((current) => [...current, { productId: "", quantity: "1", unit: "KG" }])
          }
          className="mt-3 rounded-md border border-[#176b47]/25 px-3 py-2 text-sm font-bold text-[#176b47] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]"
        >
          + Add product
        </button>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 border-t border-[#dce5df] pt-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#65736b]">
            Estimated total
          </p>
          <p className="mt-1 text-2xl font-bold text-[#1f2c25]">₹{total.toFixed(2)}</p>
        </div>
        <button
          disabled={isSubmitting}
          className="rounded-md bg-[#176b47] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#105536] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47] disabled:cursor-wait disabled:opacity-60"
        >
          {isSubmitting ? "Creating draft…" : "Create draft"}
        </button>
      </section>
      {error && (
        <p role="alert" className="mt-3 text-sm text-[#bd2027]">
          {error}
        </p>
      )}
      {success && (
        <div role="status" className="rounded-md border border-[#176b47]/20 bg-white p-4">
          <p className="text-sm font-semibold text-[#176b47]">{success}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            {createdOrderId && (
              <Link
                href={`/broker/orders/${createdOrderId}`}
                className="rounded-md bg-[#176b47] px-4 py-2 text-sm font-bold text-white"
              >
                View draft
              </Link>
            )}
            <Link
              href="/broker/orders"
              className="rounded-md border border-[#176b47]/30 px-4 py-2 text-sm font-bold text-[#176b47]"
            >
              View all orders
            </Link>
          </div>
        </div>
      )}
    </form>
  );
}
