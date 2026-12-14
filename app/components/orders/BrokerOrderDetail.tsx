"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Order = {
  id: string;
  orderNumber: string | null;
  status: string;
  totalAmount: string;
  customerName: string | null;
  rejectionReason: string | null;
  items: Array<{
    id: string;
    productName: string;
    quantity: string;
    capturedUnitPrice: string;
    capturedUnit: string;
    itemTotal: string;
  }>;
};

function statusLabel(status: string) {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function BrokerOrderDetail({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pendingAction, setPendingAction] = useState<"submit" | "cancel" | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void fetch(`/api/orders/${orderId}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) setError(body.error?.message ?? "Order could not be loaded");
        else setOrder(body.order);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Order could not be loaded");
      });
    return () => controller.abort();
  }, [orderId]);

  async function action(actionName: "submit" | "cancel") {
    setError("");
    setNotice("");
    setPendingAction(actionName);
    try {
      const response = await fetch(`/api/orders/${orderId}/${actionName}`, { method: "POST" });
      const body = await response.json();
      if (!response.ok) {
        setError(
          body.error?.message ??
            `Order could not be ${actionName === "submit" ? "submitted" : "cancelled"}`,
        );
      } else {
        setOrder((current) =>
          current ? { ...current, ...body.order, items: current.items } : current,
        );
        setNotice(actionName === "submit" ? "Submitted for approval" : "Order cancelled");
      }
    } catch {
      setError(`Order could not be ${actionName === "submit" ? "submitted" : "cancelled"}`);
    } finally {
      setPendingAction(null);
    }
  }

  if (!order)
    return (
      <div className="space-y-4">
        <Link
          href="/broker/orders"
          className="inline-flex rounded-md px-2 py-2 text-sm font-bold text-[#176b47] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]"
        >
          Back to all orders
        </Link>
        {error ? (
          <p
            role="alert"
            className="rounded-md border border-[#b43b3b]/20 bg-white p-4 text-sm text-[#9b3836]"
          >
            {error}
          </p>
        ) : (
          <div aria-label="Loading order" aria-busy="true" className="space-y-4 py-4">
            <span className="block h-6 w-52 animate-pulse rounded bg-[#e5ece7]" />
            <span className="block h-28 w-full animate-pulse rounded bg-[#e5ece7]" />
          </div>
        )}
      </div>
    );
  const canSubmit = order.status === "DRAFT" || order.status === "REJECTED";
  const canCancel = order.status === "PENDING_APPROVAL";
  return (
    <>
      <Link
        href="/broker/orders"
        className="mb-4 inline-flex rounded-lg px-1 py-2 text-sm font-bold text-[#147543] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#147543]"
      >
        Back to all orders
      </Link>
      <section className="rounded-lg border border-[#dce5df] bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#176b47]">
              {order.orderNumber ?? "Draft order"}
            </p>
            <h2 className="mt-1 text-2xl font-bold">{order.customerName}</h2>
          </div>
          <span className="whitespace-nowrap rounded bg-[#f4eedf] px-2.5 py-1.5 text-xs font-bold text-[#775a24]">
            {statusLabel(order.status)}
          </span>
        </div>
        {order.rejectionReason && (
          <p className="mt-4 rounded-xl border border-[#bd2027]/15 bg-[#bd2027]/5 p-3 text-sm">
            <strong>Rejection reason:</strong> {order.rejectionReason}
          </p>
        )}
        <div className="mt-5 overflow-x-auto rounded-md border border-[#dce5df]">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-[#f6f9f7] text-xs uppercase tracking-[0.1em] text-[#65736b]">
              <tr>
                <th className="p-3">Product</th>
                <th className="p-3">Quantity</th>
                <th className="p-3">Unit</th>
                <th className="p-3">Captured price</th>
                <th className="p-3">Line total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e7ede9]">
              {order.items.map((item) => (
                <tr key={item.id} className="transition-colors hover:bg-[#f8faf8]">
                  <td className="p-3 font-semibold text-[#1f2c25]">{item.productName}</td>
                  <td className="p-3 text-[#48564e]">{item.quantity}</td>
                  <td className="p-3 text-[#48564e]">{item.capturedUnit}</td>
                  <td className="p-3 text-[#48564e]">
                    ₹{Number(item.capturedUnitPrice).toFixed(2)}
                  </td>
                  <td className="p-3 font-bold text-[#1f2c25]">
                    ₹{Number(item.itemTotal).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-right text-xl font-bold">
          Total ₹{Number(order.totalAmount).toFixed(2)}
        </p>
        <div className="mt-5 flex gap-3">
          {canSubmit && (
            <button
              type="button"
              onClick={() => void action("submit")}
              disabled={pendingAction !== null}
              aria-busy={pendingAction === "submit"}
              className="cursor-pointer rounded-xl bg-[#147543] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#105e35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#147543] disabled:cursor-wait disabled:opacity-60"
            >
              {pendingAction === "submit" ? "Submitting…" : "Submit for approval"}
            </button>
          )}
          {canCancel && (
            <button
              type="button"
              onClick={() => void action("cancel")}
              disabled={pendingAction !== null}
              aria-busy={pendingAction === "cancel"}
              className="cursor-pointer rounded-xl border border-[#bd2027]/30 px-4 py-3 text-sm font-bold text-[#bd2027] transition-colors hover:bg-[#bd2027]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#bd2027] disabled:cursor-wait disabled:opacity-60"
            >
              {pendingAction === "cancel" ? "Cancelling…" : "Cancel order"}
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className="mt-3 text-sm text-[#bd2027]">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="mt-3 text-sm font-semibold text-[#147543]">
            {notice}
          </p>
        )}
      </section>
    </>
  );
}
