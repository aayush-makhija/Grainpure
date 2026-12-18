"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

type ReplacementLine = {
  orderItemId: string;
  productName: string;
  unit: string;
  quantity: string;
  originalQuantity: string;
  dispatched: string;
};

export function OrderReplacementForm({
  orderId,
  reviewRevision,
  initialItems,
}: {
  orderId: string;
  reviewRevision: number;
  initialItems: ReplacementLine[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const idempotencyKey = useRef<{ revision: number; key: string } | null>(null);
  const baseRevision = useRef(reviewRevision);
  const [draftRevision] = useState(reviewRevision);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draftRevision !== reviewRevision || baseRevision.current !== reviewRevision) {
      setMessage("Order data changed. Review the refreshed quantities before submitting.");
      return;
    }
    setBusy(true);
    setMessage("");
    if (idempotencyKey.current?.revision !== draftRevision) {
      idempotencyKey.current = { revision: draftRevision, key: crypto.randomUUID() };
    }
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/replacement`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewRevision: draftRevision,
          idempotencyKey: idempotencyKey.current.key,
          reason,
          items: items.map((item) => ({
            orderItemId: item.orderItemId,
            quantity: Number(item.quantity),
          })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not save the correction.");
      setMessage(
        "Order correction saved. The updated order and previous version are in the history below.",
      );
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save the correction.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="rounded-2xl border border-[#dce5df] bg-white">
      <summary className="cursor-pointer rounded-2xl p-5 font-bold text-[#176b47] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]">
        Change approved order quantities
        <span className="mt-1 block text-sm font-normal text-[#65736b]">
          Use this when the approved amounts need correcting. Existing dispatch records are kept,
          and the reason is added to the order history.
        </span>
      </summary>
      <form onSubmit={submit} className="grid gap-4 border-t border-[#e7ede9] p-5">
        <div>
          <h2 className="text-lg font-bold">Enter the corrected quantities</h2>
          <p className="mt-1 text-sm text-[#65736b]">
            The remaining amount is the new ordered quantity minus what has already been dispatched.
            You can’t reduce the order below the amount already dispatched.
          </p>
        </div>
        <div className="grid gap-3">
          {items.map((item, index) => {
            const dispatched = Number(item.dispatched);
            const currentRemaining = Math.max(0, Number(item.originalQuantity) - dispatched);
            const newRemaining = Math.max(0, Number(item.quantity) - dispatched);
            return (
              <label
                key={item.orderItemId}
                className="grid gap-2 rounded-xl border border-[#e7ede9] p-4 text-sm sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-center"
              >
                <span>
                  <span className="block font-bold">{item.productName}</span>
                  <span className="mt-1 block text-[#65736b]">
                    Already dispatched: {item.dispatched} {item.unit}
                  </span>
                  <span className="block text-[#65736b]">
                    Remaining before correction: {currentRemaining} {item.unit}
                  </span>
                  <span className="block text-[#65736b]">
                    Remaining after correction: {newRemaining} {item.unit}
                  </span>
                </span>
                <span>
                  <span className="block font-semibold">New ordered quantity ({item.unit})</span>
                  <input
                    aria-label={`New ordered quantity for ${item.productName}`}
                    type="number"
                    min={Math.max(1, dispatched)}
                    step="1"
                    required
                    value={item.quantity}
                    onChange={(event) =>
                      setItems((current) =>
                        current.map((line, lineIndex) =>
                          lineIndex === index ? { ...line, quantity: event.target.value } : line,
                        ),
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-[#ccd7d0] px-3 py-2"
                  />
                </span>
              </label>
            );
          })}
        </div>
        <label className="grid gap-1 text-sm font-semibold" htmlFor="replacement-reason">
          Why are you correcting this order?
          <textarea
            id="replacement-reason"
            required
            maxLength={1000}
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className="rounded-lg border border-[#ccd7d0] p-3"
            placeholder="Add a reason that will explain this change in the order history"
          />
        </label>
        {message && (
          <p
            role={message.startsWith("Order correction saved") ? "status" : "alert"}
            className="text-sm"
          >
            {message}
          </p>
        )}
        <div>
          <button
            type="submit"
            disabled={busy || !items.length}
            className="w-fit rounded-lg bg-[#176b47] px-4 py-2 font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Saving correction…" : "Save corrected order"}
          </button>
          <p className="mt-2 text-xs text-[#65736b]">
            This saves a new correction and keeps the previous approved order in the history.
          </p>
        </div>
      </form>
    </details>
  );
}
