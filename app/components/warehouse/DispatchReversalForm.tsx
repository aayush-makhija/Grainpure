"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DispatchReversalForm({
  dispatchId,
  disabled = false,
}: {
  dispatchId: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function reverse() {
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/warehouse/dispatches/${dispatchId}/reversal`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const body = await response.json();
      if (!response.ok) {
        setMessage(body.error?.message ?? "Reversal failed");
        return;
      }
      setMessage("Reversal recorded successfully");
      setReason("");
      router.refresh();
    } catch {
      setMessage("Reversal failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (disabled) return null;
  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
      <label className="sr-only" htmlFor={`reason-${dispatchId}`}>
        Reversal reason
      </label>
      <input
        id={`reason-${dispatchId}`}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        placeholder="Correction reason"
        className="rounded-lg border border-[#ccd7d0] px-3 py-2"
      />
      <button
        type="button"
        onClick={reverse}
        disabled={reason.trim().length < 3 || busy}
        className="rounded-lg border border-[#bd2027] px-3 py-2 font-bold text-[#9f1d22] disabled:opacity-50"
      >
        {busy ? "Recording…" : "Reverse"}
      </button>
      {message && (
        <p
          role={
            message.toLowerCase().includes("failed") || message.toLowerCase().includes("already")
              ? "alert"
              : "status"
          }
          className="sm:col-span-2 text-sm"
        >
          {message}
        </p>
      )}
    </div>
  );
}
