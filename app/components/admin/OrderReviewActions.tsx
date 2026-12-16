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
          ? "Order approved and released for warehouse dispatch."
          : "Order rejected. The reason is saved in its history.",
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
      <h2 className="text-lg font-bold">Review decision</h2>
      <label className="mt-4 block text-sm font-semibold" htmlFor="rejection-reason">
        Rejection reason
      </label>
      <textarea
        id="rejection-reason"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        rows={3}
        maxLength={1000}
        className="mt-2 w-full border p-3"
        placeholder="Explain what needs correction"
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
          Reject order
        </button>
      </div>
    </section>
  );
}
