"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type ReplacementLine = {
  orderItemId: string;
  productName: string;
  unit: string;
  quantity: string;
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
  const [draftRevision, setDraftRevision] = useState(reviewRevision);

  useEffect(() => {
    setItems(initialItems);
    setReason("");
    setMessage("");
    setDraftRevision(reviewRevision);
    baseRevision.current = reviewRevision;
    idempotencyKey.current = null;
  }, [initialItems, reviewRevision]);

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
      if (!response.ok) throw new Error(result.error?.message ?? "Could not save the replacement.");
      setMessage("Replacement saved. The previous and replacement snapshots are recorded below.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save the replacement.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-[#dce5df] bg-white p-5">
      <div>
        <h2 className="text-lg font-bold">Replace approved order quantities</h2>
        <p className="mt-1 text-sm text-[#65736b]">
          Enter the new quantity for every item. Quantities cannot be less than what has already
          been dispatched.
        </p>
      </div>
      <div className="grid gap-3">
        {items.map((item, index) => (
          <label
            key={item.orderItemId}
            className="grid gap-1 text-sm font-semibold sm:grid-cols-[1fr_auto_9rem] sm:items-center"
          >
            <span>
              {item.productName}{" "}
              <span className="font-normal text-[#65736b]">({item.dispatched} dispatched)</span>
            </span>
            <span className="font-normal text-[#65736b]">{item.unit}</span>
            <input
              aria-label={`${item.productName} replacement quantity`}
              type="number"
              min={Math.max(1, Number(item.dispatched))}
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
              className="w-full border px-3 py-2"
            />
          </label>
        ))}
      </div>
      <label className="grid gap-1 text-sm font-semibold" htmlFor="replacement-reason">
        Reason for correction
        <textarea
          id="replacement-reason"
          required
          maxLength={1000}
          rows={3}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className="border p-3"
        />
      </label>
      {message && (
        <p role={message.startsWith("Replacement saved") ? "status" : "alert"} className="text-sm">
          {message}
        </p>
      )}
      <button
        type="submit"
        disabled={busy || !items.length}
        className="w-fit rounded-lg bg-[#176b47] px-4 py-2 font-semibold text-white disabled:opacity-50"
      >
        {busy ? "Saving replacement…" : "Save replacement"}
      </button>
    </form>
  );
}
