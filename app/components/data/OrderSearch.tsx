"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

type Row = {
  id: string;
  orderNumber: string | null;
  status: string;
  customerName: string | null;
  brokerName?: string;
  createdAt: string;
};
type Result = { orders: Row[]; hasMore: boolean; offset: number; limit: number };

async function fetchOrders(
  params: {
    search: string;
    status: string;
    sort: string;
    direction: string;
    from: string;
    to: string;
  },
  nextOffset: number,
  setResult: (result: Result) => void,
  setOffset: (offset: number) => void,
  setError: (error: string) => void,
  setLoading: (loading: boolean) => void,
) {
  setLoading(true);
  setError("");
  const query = new URLSearchParams({ ...params, offset: String(nextOffset), limit: "20" });
  try {
    const response = await fetch(`/api/orders/search?${query}`, { cache: "no-store" });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error?.message ?? "Search could not be completed");
    setResult(body);
    setOffset(nextOffset);
  } catch (reason) {
    setError(reason instanceof Error ? reason.message : "Search could not be completed");
  } finally {
    setLoading(false);
  }
}

export function OrderSearch({ role }: { role: "ADMIN" | "BROKER" | "WAREHOUSE_SUPERVISOR" }) {
  const [params, setParams] = useState({
    search: "",
    status: "",
    sort: "createdAt",
    direction: "desc",
    from: "",
    to: "",
  });
  const [result, setResult] = useState<Result | null>(null);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setOffset(0);
    void fetchOrders(params, 0, setResult, setOffset, setError, setLoading);
  };
  useEffect(() => {
    void fetchOrders(params, 0, setResult, setOffset, setError, setLoading);
  }, [params]);
  const path =
    role === "ADMIN" ? "/admin/orders" : role === "BROKER" ? "/broker/orders" : "/warehouse";
  return (
    <section
      className="space-y-4 rounded-2xl border border-[#dce5df] bg-white p-4 sm:p-5"
      aria-label="Order search"
    >
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="grid gap-1 text-sm font-semibold">
          Search orders
          <input
            className="rounded-lg border border-[#cbd8cf] px-3 py-2 font-normal"
            value={params.search}
            onChange={(e) => setParams({ ...params, search: e.target.value })}
            placeholder="Order, customer, product"
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Status
          <select
            className="rounded-lg border border-[#cbd8cf] px-3 py-2 font-normal"
            value={params.status}
            onChange={(e) => setParams({ ...params, status: e.target.value })}
          >
            <option value="">All statuses</option>
            {["DRAFT", "PENDING_APPROVAL", "APPROVED", "REJECTED", "CANCELLED", "COMPLETED"].map(
              (x) => (
                <option key={x}>{x}</option>
              ),
            )}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          From date
          <input
            type="date"
            className="rounded-lg border border-[#cbd8cf] px-3 py-2 font-normal"
            value={params.from}
            onChange={(e) => setParams({ ...params, from: e.target.value })}
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          To date
          <input
            type="date"
            className="rounded-lg border border-[#cbd8cf] px-3 py-2 font-normal"
            value={params.to}
            onChange={(e) => setParams({ ...params, to: e.target.value })}
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Sort by
          <select
            className="rounded-lg border border-[#cbd8cf] px-3 py-2 font-normal"
            value={params.sort}
            onChange={(e) => setParams({ ...params, sort: e.target.value })}
          >
            {[
              ["createdAt", "Created"],
              ["submittedAt", "Submitted"],
              ["orderNumber", "Order number"],
              ["status", "Status"],
              ["customer", "Customer"],
              ["broker", "Broker"],
            ].map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Direction
          <select
            className="rounded-lg border border-[#cbd8cf] px-3 py-2 font-normal"
            value={params.direction}
            onChange={(e) => setParams({ ...params, direction: e.target.value })}
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </label>
        <button className="self-end rounded-lg bg-[#176b47] px-4 py-2.5 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]">
          Search
        </button>
      </form>
      {loading ? (
        <p role="status" aria-busy="true" className="py-5 text-sm text-[#65736b]">
          Loading orders…
        </p>
      ) : error ? (
        <p role="alert" className="py-5 text-sm text-[#9b3836]">
          {error}
        </p>
      ) : !result?.orders.length ? (
        <p className="py-5 text-sm text-[#65736b]">No matching orders found.</p>
      ) : (
        <>
          <div className="divide-y divide-[#e7ede9] border-y border-[#e7ede9]">
            {result.orders.map((row) => (
              <article
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <div>
                  <p className="font-bold">
                    {row.orderNumber ?? "Draft"} · {row.status.replaceAll("_", " ")}
                  </p>
                  <p className="text-[#65736b]">
                    {row.customerName ?? "No customer"}
                    {row.brokerName ? ` · ${row.brokerName}` : ""} ·{" "}
                    {new Date(row.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Link
                  className="font-bold text-[#176b47] underline"
                  href={
                    role === "ADMIN"
                      ? `/admin/orders/${row.id}`
                      : role === "BROKER"
                        ? `/broker/orders/${row.id}`
                        : path
                  }
                >
                  View
                </Link>
              </article>
            ))}
          </div>
          <nav aria-label="Search result pages" className="flex justify-between">
            <button
              disabled={offset === 0}
              onClick={() =>
                void fetchOrders(
                  params,
                  Math.max(0, offset - 20),
                  setResult,
                  setOffset,
                  setError,
                  setLoading,
                )
              }
              className="rounded border px-3 py-2 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="self-center text-sm text-[#65736b]">
              Showing {offset + 1}–{offset + result.orders.length}
            </span>
            <button
              disabled={!result.hasMore}
              onClick={() =>
                void fetchOrders(params, offset + 20, setResult, setOffset, setError, setLoading)
              }
              className="rounded border px-3 py-2 disabled:opacity-40"
            >
              Next
            </button>
          </nav>
        </>
      )}
    </section>
  );
}
