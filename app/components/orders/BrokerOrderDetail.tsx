"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Order = {
  id: string;
  orderNumber: string | null;
  status: string;
  reviewRevision: number;
  totalAmount: string;
  customerName: string | null;
  rejectionReason: string | null;
  items: Array<{
    id: string;
    productId: string;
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
  const [pendingAction, setPendingAction] = useState<"submit" | "cancel" | "save" | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editLines, setEditLines] = useState<Array<{ productId: string; quantity: string }>>([]);
  const [products, setProducts] = useState<
    Array<{ id: string; name: string; unitPrice: string; unit: string }>
  >([]);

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
    if (!order) return;
    setError("");
    setNotice("");
    setPendingAction(actionName);
    try {
      const response = await fetch(`/api/orders/${orderId}/${actionName}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewRevision: order.reviewRevision }),
      });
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

  async function startEditing() {
    if (!order) return;
    setError("");
    setNotice("");
    setEditLines(
      order.items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
    );
    setIsEditing(true);
    try {
      const response = await fetch("/api/products", { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "Products could not be loaded");
      setProducts(body.products ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Products could not be loaded");
    }
  }

  async function saveEdit() {
    if (!order) return;
    setError("");
    setNotice("");
    setPendingAction("save");
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: editLines.map((line) => ({
            productId: line.productId,
            quantity: Number(line.quantity),
            legacyUnitPrice: products.find((product) => product.id === line.productId)
              ? Number(products.find((product) => product.id === line.productId)?.unitPrice)
              : undefined,
          })),
        }),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.error?.message ?? "Order could not be updated");
      } else {
        setOrder(body.order);
        setIsEditing(false);
        setNotice("Order items updated");
      }
    } catch {
      setError("Order could not be updated");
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
  const canEdit = ["DRAFT", "REJECTED", "PENDING_APPROVAL"].includes(order.status);
  const editProductIds = editLines.map((line) => line.productId).filter(Boolean);
  const hasDuplicateEditLines = isEditing && new Set(editProductIds).size !== editProductIds.length;
  const hasInvalidEditLines =
    isEditing &&
    (editLines.length === 0 ||
      editLines.some(
        (line) =>
          !line.productId ||
          !Number.isSafeInteger(Number(line.quantity)) ||
          Number(line.quantity) <= 0,
      ) ||
      hasDuplicateEditLines);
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
        {!isEditing && (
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
        )}
        <p className="mt-4 text-right text-xl font-bold">
          Total ₹{Number(order.totalAmount).toFixed(2)}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {canEdit && !isEditing && (
            <button
              type="button"
              onClick={() => void startEditing()}
              disabled={pendingAction !== null}
              className="cursor-pointer rounded-xl border border-[#176b47]/30 px-4 py-3 text-sm font-bold text-[#176b47] transition-colors hover:bg-[#176b47]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47] disabled:cursor-wait disabled:opacity-60"
            >
              Edit order
            </button>
          )}
          {isEditing && (
            <>
              <button
                type="button"
                onClick={() => void saveEdit()}
                disabled={pendingAction !== null || hasInvalidEditLines || !canEdit}
                aria-busy={pendingAction === "save"}
                className="cursor-pointer rounded-xl bg-[#176b47] px-4 py-3 text-sm font-bold text-white disabled:cursor-wait disabled:opacity-60"
              >
                {pendingAction === "save" ? "Saving…" : "Save changes"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setError("");
                  setNotice("");
                }}
                disabled={pendingAction !== null}
                className="cursor-pointer rounded-xl border border-[#dce5df] px-4 py-3 text-sm font-bold text-[#65736b]"
              >
                Cancel editing
              </button>
            </>
          )}
          {canSubmit && (
            <button
              type="button"
              onClick={() => void action("submit")}
              disabled={pendingAction !== null || isEditing}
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
              disabled={pendingAction !== null || isEditing}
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
        {isEditing ? (
          <div className="mt-5 space-y-3">
            {editLines.map((line, index) => {
              const product = products.find((item) => item.id === line.productId);
              return (
                <div
                  key={index}
                  className="grid gap-3 rounded-md border border-[#dce5df] p-3 sm:grid-cols-[minmax(0,1fr)_8rem_8rem_auto] sm:items-end"
                >
                  <label className="grid gap-1.5 text-sm font-medium text-[#65736b]">
                    Product
                    <select
                      required
                      value={line.productId}
                      onChange={(event) =>
                        setEditLines((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, productId: event.target.value } : item,
                          ),
                        )
                      }
                      className="w-full px-3 py-2.5 text-[#1f2c25]"
                    >
                      <option value="" disabled>
                        Select a product
                      </option>
                      {products.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1.5 text-sm font-medium text-[#65736b]">
                    Quantity
                    <input
                      required
                      type="number"
                      min="1"
                      step="1"
                      value={line.quantity}
                      onChange={(event) =>
                        setEditLines((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, quantity: event.target.value } : item,
                          ),
                        )
                      }
                      className="w-full px-3 py-2.5 text-[#1f2c25]"
                    />
                  </label>
                  <div className="grid gap-1.5 text-sm">
                    <span className="font-medium text-[#65736b]">Line total</span>
                    <span className="py-2.5 font-bold text-[#1f2c25]">
                      {product
                        ? `₹${(Number(product.unitPrice) * Number(line.quantity || 0)).toFixed(2)}`
                        : "—"}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove product"
                    onClick={() =>
                      setEditLines((current) =>
                        current.filter((_, itemIndex) => itemIndex !== index),
                      )
                    }
                    className="h-10 w-10 justify-self-end rounded-md border border-[#dce5df] font-bold text-[#b43b3b] hover:bg-[#b43b3b]/5"
                  >
                    ×
                  </button>
                </div>
              );
            })}
            {editLines.length === 0 && (
              <p className="rounded-md border border-[#dce5df] p-4 text-sm text-[#65736b]">
                Add at least one product to the order.
              </p>
            )}
            {hasDuplicateEditLines && (
              <p
                role="alert"
                className="rounded-md border border-[#bd2027]/20 p-3 text-sm text-[#9b3836]"
              >
                Each product can appear only once per order.
              </p>
            )}
            <button
              type="button"
              onClick={() =>
                setEditLines((current) => [...current, { productId: "", quantity: "1" }])
              }
              className="rounded-md border border-[#176b47]/25 px-3 py-2 text-sm font-bold text-[#176b47]"
            >
              + Add product
            </button>
          </div>
        ) : null}
      </section>
    </>
  );
}
