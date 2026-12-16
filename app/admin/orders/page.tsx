import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/app/components/layout/AppShell";
import { auth } from "@/src/auth/auth";
import { desc, eq } from "drizzle-orm";
import { db } from "@/src/db";
import { brokers, customers, orders, users } from "@/src/db/schema";

const PAGE_SIZE = 50;

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "ADMIN") redirect(`/${session.user.role === "BROKER" ? "broker" : "warehouse"}`);

  const query = await searchParams;
  const selectedStatus = ["PENDING_APPROVAL", "APPROVED", "REJECTED"].includes(query.status ?? "")
    ? query.status!
    : "PENDING_APPROVAL";
  const page = Math.max(1, Number.isSafeInteger(Number(query.page)) ? Number(query.page) : 1);
  const rows = await db.select({ id: orders.id, orderNumber: orders.orderNumber, status: orders.status,
    totalAmount: orders.totalAmount, submittedAt: orders.submittedAt, brokerName: users.name,
    customerName: customers.name }).from(orders).innerJoin(brokers, eq(orders.brokerId, brokers.id))
    .innerJoin(users, eq(brokers.userId, users.id)).innerJoin(customers, eq(orders.customerId, customers.id))
    .where(selectedStatus === "PENDING_APPROVAL" ? eq(orders.status, "PENDING_APPROVAL") : eq(orders.status, selectedStatus as "APPROVED" | "REJECTED"))
    .orderBy(desc(orders.submittedAt), desc(orders.createdAt), desc(orders.id))
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE);

  const hasNextPage = rows.length > PAGE_SIZE;
  const visibleRows = rows.slice(0, PAGE_SIZE);
  const pageHref = (nextPage: number) => `/admin/orders?status=${selectedStatus}&page=${nextPage}`;

  const statusLabel = selectedStatus.replaceAll("_", " ");
  return <AppShell title="Order review" homeHref="/admin" userName={session.user.name ?? "Admin"}
    navigation={[{ href: "/admin", label: "Overview" }, { href: "/admin/orders", label: "Order review" }, { href: "/admin/users", label: "Accounts & invitations" }]}>
    <section className="grid gap-5">
      <div><p className="text-xs font-bold uppercase tracking-widest text-[#176b47]">Admin workspace</p><h2 className="mt-2 text-3xl font-bold">Order review queue</h2><p className="mt-2 text-[#65736b]">Review submitted orders and revisit prior decisions.</p></div>
      <nav aria-label="Order status" className="flex flex-wrap gap-2">{[["PENDING_APPROVAL", "Awaiting review"], ["APPROVED", "Approved"], ["REJECTED", "Rejected"]].map(([value, label]) => <Link key={value} href={`/admin/orders?status=${value}`} aria-current={selectedStatus === value ? "page" : undefined} className={`rounded-full border px-4 py-2 text-sm font-semibold ${selectedStatus === value ? "border-[#176b47] bg-[#176b47] text-white" : "border-[#dce5df] bg-white text-[#405148]"}`}>{label}</Link>)}</nav>
      {visibleRows.length === 0 ? <div className="rounded-2xl border border-dashed border-[#b9c8be] bg-white p-8 text-center"><h3 className="font-bold">No {statusLabel.toLowerCase()} orders</h3><p className="mt-1 text-sm text-[#65736b]">Orders in this status will appear here.</p></div> :
        <div className="overflow-hidden rounded-2xl border border-[#dce5df] bg-white"><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-[#f2f6f3] text-xs uppercase tracking-wide text-[#65736b]"><tr><th className="p-4">Order</th><th className="p-4">Broker</th><th className="p-4">Customer</th><th className="p-4">Submitted</th><th className="p-4">Total</th><th className="p-4">Details</th></tr></thead><tbody>{visibleRows.map((order) => <tr key={order.id} className="border-t border-[#e7ede9]"><td className="p-4 font-semibold">{order.orderNumber ?? "Draft"}</td><td className="p-4">{order.brokerName}</td><td className="p-4">{order.customerName}</td><td className="p-4">{order.submittedAt?.toLocaleString() ?? "—"}</td><td className="p-4">₹{order.totalAmount}</td><td className="p-4"><Link className="font-semibold text-[#176b47] underline-offset-4 hover:underline" href={`/admin/orders/${order.id}`}>{selectedStatus === "PENDING_APPROVAL" ? "Review order" : "View decision"}</Link></td></tr>)}</tbody></table></div></div>}
      <nav aria-label="Order pages" className="flex items-center justify-between gap-4">
        <p className="text-sm text-[#65736b]">Page {page}</p>
        <div className="flex gap-2">
          {page > 1 ? <Link rel="prev" href={pageHref(page - 1)} className="rounded-lg border border-[#dce5df] bg-white px-4 py-2 text-sm font-semibold">Previous</Link> : <span aria-disabled="true" className="rounded-lg border border-[#e7ede9] px-4 py-2 text-sm text-[#9aa59e]">Previous</span>}
          {hasNextPage ? <Link rel="next" href={pageHref(page + 1)} className="rounded-lg border border-[#dce5df] bg-white px-4 py-2 text-sm font-semibold">Next</Link> : <span aria-disabled="true" className="rounded-lg border border-[#e7ede9] px-4 py-2 text-sm text-[#9aa59e]">Next</span>}
        </div>
      </nav>
    </section>
  </AppShell>;
}
