"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Order = {
  id: string;
  orderNumber: string | null;
  status: string;
  totalAmount: string;
  customerName: string | null;
  createdAt: string;
};

function statusLabel(status: string) {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function statusStyle(status: string) {
  if (["APPROVED", "COMPLETED"].includes(status)) return "bg-[#e3f0e8] text-[#176b47]";
  if (status === "REJECTED" || status === "CANCELLED") return "bg-[#f7e7e5] text-[#9b3836]";
  return "bg-[#f4eedf] text-[#775a24]";
}

export function BrokerOrderList() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/orders", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) setError(body.error?.message ?? "Orders could not be loaded");
        else setOrders(body.orders ?? []);
        setLoading(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Orders could not be loaded. Try again.");
        setLoading(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#dce5df] pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#176b47]">Orders</p>
          <h2 className="mt-1 text-2xl font-bold text-[#1f2c25]">Order history</h2>
        </div>
        <Link
          href="/broker/orders/new"
          className="cursor-pointer rounded-md bg-[#176b47] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#105536] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]"
        >
          New order
        </Link>
      </div>
      {loading ? (
        <div aria-label="Loading orders" aria-busy="true" className="divide-y divide-[#e7ede9]">
          {[0, 1, 2].map((row) => (
            <div key={row} className="grid grid-cols-[1fr_auto] gap-3 py-5 sm:grid-cols-4">
              <span className="h-4 w-28 animate-pulse rounded bg-[#e5ece7]" />
              <span className="h-4 w-32 animate-pulse rounded bg-[#e5ece7]" />
              <span className="hidden h-6 w-28 animate-pulse rounded bg-[#e5ece7] sm:block" />
              <span className="h-4 w-20 animate-pulse rounded bg-[#e5ece7]" />
            </div>
          ))}
        </div>
      ) : error ? (
        <p
          role="alert"
          className="rounded-md border border-[#b43b3b]/20 bg-white p-4 text-sm text-[#9b3836]"
        >
          {error}
        </p>
      ) : orders.length === 0 ? (
        <div className="border-y border-[#dce5df] py-10 text-center">
          <p className="font-semibold text-[#1f2c25]">No orders yet</p>
          <p className="mt-1 text-sm text-[#65736b]">Create an order to start tracking it here.</p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-lg border border-[#dce5df] bg-white md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f6f9f7] text-xs uppercase tracking-[0.1em] text-[#65736b]">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">
                    <span className="sr-only">Open order</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e7ede9]">
                {orders.map((order) => (
                  <tr key={order.id} className="transition-colors hover:bg-[#f8faf8]">
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-[#1f2c25]">
                      {order.orderNumber ?? "Draft"}
                    </td>
                    <td className="px-4 py-3.5 text-[#48564e]">{order.customerName ?? "—"}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex whitespace-nowrap rounded px-2 py-1 text-xs font-bold ${statusStyle(order.status)}`}
                      >
                        {statusLabel(order.status)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-[#1f2c25]">
                      ₹{Number(order.totalAmount).toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        className="font-bold text-[#176b47] hover:underline"
                        href={`/broker/orders/${order.id}`}
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="divide-y divide-[#dce5df] border-y border-[#dce5df] md:hidden">
            {orders.map((order) => (
              <article
                key={order.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 py-4"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-[#1f2c25]">{order.customerName ?? "—"}</p>
                  <p className="mt-0.5 truncate text-sm text-[#65736b]">
                    {order.orderNumber ?? "Draft"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-[#1f2c25]">
                    ₹{Number(order.totalAmount).toFixed(2)}
                  </p>
                  <Link
                    className="mt-1 inline-block text-sm font-bold text-[#176b47]"
                    href={`/broker/orders/${order.id}`}
                  >
                    View order
                  </Link>
                </div>
                <span
                  className={`col-span-2 w-fit rounded px-2 py-1 text-xs font-bold ${statusStyle(order.status)}`}
                >
                  {statusLabel(order.status)}
                </span>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
