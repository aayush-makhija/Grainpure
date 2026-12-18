import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { AppShell } from "@/app/components/layout/AppShell";
import { auth } from "@/src/auth/auth";
import { db } from "@/src/db";
import { brokers, customers, orders, users } from "@/src/db/schema";

const PAGE_SIZE = 50;
const STATUS_TABS = [
  { value: "PENDING_APPROVAL", label: "Awaiting review" },
  { value: "APPROVED", label: "Approved" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Returned to Broker" },
  { value: "CANCELLED", label: "Cancelled" },
] as const;

function statusTone(status: string) {
  switch (status) {
    case "PENDING_APPROVAL":
      return "bg-[#fff3d6] text-[#805716]";
    case "APPROVED":
      return "bg-[#eaf5ed] text-[#176b47]";
    case "COMPLETED":
      return "bg-[#176b47] text-white";
    case "REJECTED":
      return "bg-[#fff0f0] text-[#9f1d22]";
    default:
      return "bg-[#f2f6f3] text-[#65736b]";
  }
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "ADMIN")
    redirect(`/${session.user.role === "BROKER" ? "broker" : "warehouse"}`);

  const query = await searchParams;
  const selectedStatus = STATUS_TABS.some((tab) => tab.value === query.status)
    ? query.status!
    : "PENDING_APPROVAL";
  const statusTab = STATUS_TABS.find((tab) => tab.value === selectedStatus)!;
  const page = Math.max(1, Number.isSafeInteger(Number(query.page)) ? Number(query.page) : 1);
  const rows = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      totalAmount: orders.totalAmount,
      submittedAt: orders.submittedAt,
      updatedAt: orders.updatedAt,
      brokerName: users.name,
      customerName: customers.name,
    })
    .from(orders)
    .innerJoin(brokers, eq(orders.brokerId, brokers.id))
    .innerJoin(users, eq(brokers.userId, users.id))
    .innerJoin(customers, eq(orders.customerId, customers.id))
    .where(eq(orders.status, selectedStatus as (typeof STATUS_TABS)[number]["value"]))
    .orderBy(desc(orders.updatedAt), desc(orders.createdAt), desc(orders.id))
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE);

  const hasNextPage = rows.length > PAGE_SIZE;
  const visibleRows = rows.slice(0, PAGE_SIZE);
  const pageHref = (nextPage: number) => `/admin/orders?status=${selectedStatus}&page=${nextPage}`;

  return (
    <AppShell
      title="Order review"
      homeHref="/admin"
      userName={session.user.name ?? "Admin"}
      navigation={[
        { href: "/admin", label: "Overview" },
        { href: "/admin/orders", label: "Order review" },
        { href: "/admin/users", label: "Accounts & invitations" },
      ]}
    >
      <section className="grid gap-5">
        <header>
          <p className="text-xs font-bold uppercase tracking-widest text-[#176b47]">
            Admin workspace
          </p>
          <h2 className="mt-2 text-3xl font-bold">Orders</h2>
          <p className="mt-2 text-[#65736b]">
            Check each order’s current status, customer, Broker, and total. Open an order to see
            quantities, dispatch progress, and its full history.
          </p>
        </header>

        <nav aria-label="Filter orders by status" className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <Link
              key={tab.value}
              href={`/admin/orders?status=${tab.value}`}
              aria-current={selectedStatus === tab.value ? "page" : undefined}
              className={`rounded-full border px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47] ${
                selectedStatus === tab.value
                  ? "border-[#176b47] bg-[#176b47] text-white"
                  : "border-[#dce5df] bg-white text-[#405148] hover:bg-[#f2f6f3]"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </nav>

        {visibleRows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#b9c8be] bg-white p-8 text-center">
            <h3 className="font-bold">No {statusTab.label.toLowerCase()} orders</h3>
            <p className="mt-1 text-sm text-[#65736b]">Orders with this status will appear here.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[#dce5df] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-[#f2f6f3] text-xs uppercase tracking-wide text-[#65736b]">
                  <tr>
                    <th className="p-4">Order</th>
                    <th className="p-4">Current status</th>
                    <th className="p-4">Broker</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Last submitted</th>
                    <th className="p-4">Total</th>
                    <th className="p-4">Next step</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((order) => (
                    <tr key={order.id} className="border-t border-[#e7ede9]">
                      <td className="p-4 font-semibold">{order.orderNumber ?? "Order"}</td>
                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${statusTone(order.status)}`}
                        >
                          {order.status === "PENDING_APPROVAL"
                            ? "Awaiting review"
                            : order.status === "REJECTED"
                              ? "Returned to Broker"
                              : order.status.charAt(0) + order.status.slice(1).toLowerCase()}
                        </span>
                      </td>
                      <td className="p-4">{order.brokerName}</td>
                      <td className="p-4">{order.customerName}</td>
                      <td className="p-4">{order.submittedAt?.toLocaleString() ?? "—"}</td>
                      <td className="p-4">₹{order.totalAmount}</td>
                      <td className="p-4">
                        <Link
                          className="inline-flex rounded-lg bg-[#176b47] px-3 py-2 font-bold text-white hover:bg-[#105536] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]"
                          href={`/admin/orders/${order.id}`}
                        >
                          {order.status === "PENDING_APPROVAL"
                            ? "Review order"
                            : "View status and history"}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <nav aria-label="Order pages" className="flex items-center justify-between gap-4">
          <p className="text-sm text-[#65736b]">Page {page}</p>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link
                rel="prev"
                href={pageHref(page - 1)}
                className="rounded-lg border border-[#dce5df] bg-white px-4 py-2 text-sm font-semibold"
              >
                Previous page
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="rounded-lg border border-[#e7ede9] px-4 py-2 text-sm text-[#9aa59e]"
              >
                Previous page
              </span>
            )}
            {hasNextPage ? (
              <Link
                rel="next"
                href={pageHref(page + 1)}
                className="rounded-lg border border-[#dce5df] bg-white px-4 py-2 text-sm font-semibold"
              >
                Next page
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="rounded-lg border border-[#e7ede9] px-4 py-2 text-sm text-[#9aa59e]"
              >
                Next page
              </span>
            )}
          </div>
        </nav>
      </section>
    </AppShell>
  );
}
