"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function WarehouseDispatchForm({
  orderId,
  items,
}: {
  orderId: string;
  items: Array<{
    id: string;
    productName?: string;
    quantity: string;
    capturedUnit: string;
    dispatchedQuantity: string;
    pendingQuantity: string;
  }>;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>({});
  const [remarks, setRemarks] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function dispatch() {
    setSubmitting(true);
    setMessage(null);
    const dispatchItems = items
      .filter((item) => Number(values[item.id] ?? 0) > 0)
      .map((item) => ({
        orderItemId: item.id,
        quantity: Number(values[item.id]),
        unit: item.capturedUnit,
      }));
    try {
      const response = await fetch(`/api/warehouse/orders/${orderId}/dispatches`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ remarks, items: dispatchItems }),
      });
      const body = await response.json();
      if (!response.ok) {
        setMessage(body.error?.message ?? "Dispatch could not be submitted");
        return;
      }
      setValues({});
      setMessage("Dispatch recorded successfully");
      router.refresh();
    } catch {
      setMessage("Dispatch could not be submitted. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#dce5df] bg-white p-5">
      <h2 className="text-xl font-bold">Dispatch quantities</h2>
      <div className="mt-4 grid gap-3">
        {items.map((item) => (
          <label
            key={item.id}
            className="grid gap-2 rounded-xl border border-[#e3e9e5] p-4 sm:grid-cols-[1fr_180px] sm:items-end"
          >
            <span>
              <span className="block font-semibold">{item.productName ?? "Order item"}</span>
              <span className="mt-1 block text-sm text-[#65736b]">
                Ordered {item.quantity} {item.capturedUnit} · Dispatched {item.dispatchedQuantity} ·
                Pending {item.pendingQuantity}
              </span>
            </span>
            <span>
              <span className="block text-xs font-bold uppercase tracking-wide text-[#65736b]">
                Quantity
              </span>
              <input
                type="number"
                min="1"
                max={item.pendingQuantity}
                step="1"
                value={values[item.id] ?? ""}
                onChange={(event) =>
                  setValues((current) => ({ ...current, [item.id]: event.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-[#ccd7d0] px-3 py-2"
                aria-label={`Dispatch quantity for ${item.productName ?? "order item"} in ${item.capturedUnit}`}
              />
            </span>
          </label>
        ))}
      </div>
      <label className="mt-4 block text-sm font-semibold">
        Remarks
        <textarea
          value={remarks}
          onChange={(event) => setRemarks(event.target.value)}
          className="mt-1 w-full rounded-lg border border-[#ccd7d0] px-3 py-2"
          rows={3}
        />
      </label>
      {message && (
        <p
          role={message.includes("could not") || message.includes("exceeds") ? "alert" : "status"}
          className="mt-3 text-sm font-semibold text-[#176b47]"
        >
          {message}
        </p>
      )}
      <button
        type="button"
        disabled={submitting}
        onClick={dispatch}
        className="mt-4 rounded-lg bg-[#176b47] px-5 py-2.5 font-bold text-white disabled:opacity-60"
      >
        {submitting ? "Recording…" : "Record dispatch"}
      </button>
    </section>
  );
}
