import Link from "next/link";
import { AppShell } from "@/app/components/layout/AppShell";
import { auth } from "@/src/auth/auth";
import { redirect } from "next/navigation";
import { getWarehouseDashboard } from "@/src/features/dispatches/dispatch-service";
import { OrderSearch } from "@/app/components/data/OrderSearch";

export default async function WarehousePage() {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "WAREHOUSE_SUPERVISOR")
    redirect(session.user.role === "ADMIN" ? "/admin" : "/broker");

  const dashboard = await getWarehouseDashboard();
  const name = session.user.name ?? "Supervisor";
  const summaryCards = [
    {
      label: "Approved",
      count: dashboard.approvedCount,
      description: "Orders ready to dispatch",
      href: "#work-orders",
      style: "border-[#147543]/15 bg-white",
    },
    {
      label: "Partial",
      count: dashboard.partialCount,
      description: "Orders with dispatches in progress",
      href: "#work-orders",
      style: "border-[#d6a45d]/35 bg-[#d6a45d]/15",
    },
    {
      label: "Completed",
      count: dashboard.completedCount,
      description: "Fully dispatched orders",
      href: "/warehouse/dispatches",
      style: "border-[#bd2027]/15 bg-white",
    },
  ];

  return (
    <AppShell
      title="Warehouse dashboard"
      homeHref="/warehouse"
      userName={name}
      navigation={[
        { href: "/warehouse", label: "Dashboard" },
        { href: "/warehouse/dispatches", label: "Dispatch history" },
      ]}
    >
      <section className="grid gap-6">
        <div className="rounded-3xl bg-[#a86b38] p-6 text-white shadow-[0_20px_50px_-30px_rgba(168,107,56,0.75)] sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/70">Hi, {name}</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight">Dispatch overview</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/85">
            Orders appear here after Admin approval. Open an approved order to record a full or
            partial dispatch and track its remaining quantities.
          </p>
          <Link
            href="/warehouse/dispatches"
            className="mt-5 inline-flex rounded-lg border border-white/50 px-4 py-2 text-sm font-bold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            View dispatch history
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {summaryCards.map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className={`rounded-2xl border p-5 shadow-[0_14px_38px_-28px_rgba(92,54,28,0.55)] transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47] ${card.style}`}
            >
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#81796d]">
                {card.label}
              </p>
              <p className="mt-3 text-3xl font-bold">{card.count}</p>
              <p className="mt-1 text-sm text-[#81796d]">{card.description}</p>
            </Link>
          ))}
        </div>

        <OrderSearch role="WAREHOUSE_SUPERVISOR" />

        <section id="work-orders" className="grid gap-4 scroll-mt-40">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold">Orders ready for dispatch</h2>
              <p className="mt-1 text-sm text-[#65736b]">
                Approved orders stay here until every item has been dispatched.
              </p>
            </div>
          </div>

          {dashboard.workOrders.length === 0 ? (
            <div
              role="status"
              className="rounded-2xl border border-dashed border-[#cbd8cf] bg-white p-8 text-center"
            >
              <h3 className="text-lg font-bold">No approved orders waiting</h3>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[#65736b]">
                When an Admin approves a Broker order, it will show up here with a link to enter
                dispatch quantities. Completed work remains available in dispatch history.
              </p>
              <Link
                href="/warehouse/dispatches"
                className="mt-4 inline-flex rounded-lg border border-[#176b47]/30 px-4 py-2 text-sm font-bold text-[#176b47] hover:bg-[#176b47]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]"
              >
                Open dispatch history
              </Link>
            </div>
          ) : (
            <div className="grid gap-3">
              {dashboard.workOrders.map((order) => (
                <article
                  key={order.id}
                  className="flex flex-col gap-4 rounded-2xl border border-[#dce5df] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-widest text-[#176b47]">
                      {order.orderNumber ?? "Approved order"}
                    </p>
                    <h3 className="mt-1 truncate text-lg font-bold">{order.customerName}</h3>
                    <p className="mt-1 text-sm text-[#65736b]">Broker: {order.brokerName}</p>
                    <p className="mt-2 text-sm text-[#65736b]">
                      {order.dispatchedItemCount} of {order.itemCount} items started ·{" "}
                      {order.pendingItemCount} items still pending
                    </p>
                    <p className="mt-1 text-xs text-[#81796d]">
                      Updated {order.updatedAt.toLocaleString()}
                    </p>
                  </div>
                  <Link
                    href={`/warehouse/orders/${order.id}/dispatch`}
                    className="inline-flex shrink-0 justify-center rounded-lg bg-[#176b47] px-5 py-3 text-sm font-bold text-white hover:bg-[#105536] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]"
                  >
                    {order.dispatchedItemCount > 0 ? "Continue dispatch" : "Start dispatch"}
                  </Link>
                </article>
              ))}
            </div>
          )}
        </section>
      </section>
    </AppShell>
  );
}
