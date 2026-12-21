"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function OrderReviewActions({
  orderId,
  reviewRevision,
}: {
  orderId: string;
  reviewRevision: number;
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function decide(action: "approve" | "reject") {
    if (action === "reject" && !reason.trim()) {
      setMessage("Enter a reason before rejecting this order.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewRevision, ...(action === "reject" ? { reason } : {}) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not save the decision.");
      setMessage(
        action === "approve"
          ? "Order approved and sent to the Warehouse for dispatch."
          : "Order returned to the Broker. Your message is saved in its history.",
      );
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save the decision.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-label="Review decision"
      className="rounded-2xl border border-[#dce5df] bg-white p-5"
    >
      <h2 className="text-lg font-bold">Choose what happens next</h2>
      <p className="mt-1 text-sm leading-6 text-[#65736b]">
        Approve the order to send it to the Warehouse. If the Broker needs to change anything,
        return it with a message explaining what to fix.
      </p>
      <label className="mt-4 block text-sm font-semibold" htmlFor="rejection-reason">
        Message to the Broker (required when returning the order)
      </label>
      <textarea
        id="rejection-reason"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        rows={3}
        maxLength={1000}
        className="mt-2 w-full border p-3"
        placeholder="Explain what needs to be corrected"
      />
      {message && (
        <p role="alert" className="mt-2 text-sm text-[#b43b3b]">
          {message}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => decide("approve")}
          className="rounded-lg bg-[#176b47] px-4 py-2 font-semibold text-white disabled:opacity-50"
        >
          Approve order
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => decide("reject")}
          className="rounded-lg border border-[#b43b3b] px-4 py-2 font-semibold text-[#9c3030] disabled:opacity-50"
        >
          Return to Broker
        </button>
      </div>
    </section>
  );
}
