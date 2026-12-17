import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { AppShell } from "@/app/components/layout/AppShell";
import { OrderReviewActions } from "@/app/components/admin/OrderReviewActions";
import { OrderReplacementForm } from "@/app/components/admin/OrderReplacementForm";
import { auth } from "@/src/auth/auth";
import { db } from "@/src/db";
import {
  brokers,
  customers,
  orderItems,
  orderStatusHistory,
  orders,
  products,
  replacementRecords,
  users,
} from "@/src/db/schema";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "ADMIN")
    redirect(`/${session.user.role === "BROKER" ? "broker" : "warehouse"}`);
  const { id } = await params;
  const [reviewRows, history, replacements] = await Promise.all([
    db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        status: orders.status,
        reviewRevision: orders.reviewRevision,
        totalAmount: orders.totalAmount,
        createdAt: orders.createdAt,
        submittedAt: orders.submittedAt,
        approvedAt: orders.approvedAt,
        rejectedAt: orders.rejectedAt,
        rejectionReason: orders.rejectionReason,
        brokerName: users.name,
        brokerId: brokers.id,
        customerName: customers.name,
        itemId: orderItems.id,
        productName: products.name,
        quantity: orderItems.quantity,
        capturedUnitPrice: orderItems.capturedUnitPrice,
        capturedUnit: orderItems.capturedUnit,
        itemTotal: orderItems.itemTotal,
        dispatchedQuantity: orderItems.dispatchedQuantity,
        pendingQuantity: orderItems.pendingQuantity,
      })
      .from(orders)
      .innerJoin(brokers, eq(orders.brokerId, brokers.id))
      .innerJoin(users, eq(brokers.userId, users.id))
      .innerJoin(customers, eq(orders.customerId, customers.id))
      .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
      .innerJoin(products, eq(orderItems.productId, products.id))
      .where(eq(orders.id, id)),
    db
      .select({
        previousStatus: orderStatusHistory.previousStatus,
        newStatus: orderStatusHistory.newStatus,
        remarks: orderStatusHistory.remarks,
        createdAt: orderStatusHistory.createdAt,
        actorName: users.name,
      })
      .from(orderStatusHistory)
      .leftJoin(users, eq(orderStatusHistory.actorId, users.id))
      .where(eq(orderStatusHistory.orderId, id))
      .orderBy(asc(orderStatusHistory.createdAt)),
    db.select().from(replacementRecords).where(eq(replacementRecords.orderId, id)),
  ]);
  const firstRow = reviewRows[0];
  if (!firstRow) notFound();
  const order = {
    id: firstRow.id,
    orderNumber: firstRow.orderNumber,
    status: firstRow.status,
    reviewRevision: firstRow.reviewRevision,
    totalAmount: firstRow.totalAmount,
    createdAt: firstRow.createdAt,
    submittedAt: firstRow.submittedAt,
    approvedAt: firstRow.approvedAt,
    rejectedAt: firstRow.rejectedAt,
    rejectionReason: firstRow.rejectionReason,
    brokerName: firstRow.brokerName,
    brokerId: firstRow.brokerId,
    customerName: firstRow.customerName,
  };
  const items = reviewRows.map((row) => ({
    id: row.itemId,
    productName: row.productName,
    quantity: row.quantity,
    capturedUnitPrice: row.capturedUnitPrice,
    capturedUnit: row.capturedUnit,
    itemTotal: row.itemTotal,
    dispatchedQuantity: row.dispatchedQuantity,
    pendingQuantity: row.pendingQuantity,
  }));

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
      <div className="grid gap-6">
        <div>
          <Link
            href={`/admin/orders?status=${order.status === "APPROVED" || order.status === "REJECTED" ? order.status : "PENDING_APPROVAL"}`}
            className="text-sm font-semibold text-[#176b47]"
          >
            ← Back to order list
          </Link>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#176b47]">
                {order.orderNumber ?? "Order"}
              </p>
              <h2 className="mt-1 text-3xl font-bold">{order.customerName}</h2>
              <p className="mt-2 text-[#65736b]">Broker: {order.brokerName}</p>
            </div>
            <span className="rounded-full bg-[#fff3d6] px-3 py-1 text-sm font-semibold text-[#805716]">
              {order.status.replaceAll("_", " ")}
            </span>
          </div>
        </div>
        {(order.status === "APPROVED" || order.status === "REJECTED") && (
          <section
            role="status"
            className={`rounded-2xl border p-5 ${order.status === "APPROVED" ? "border-[#b9d7c6] bg-[#eef8f1]" : "border-[#f0d7d7] bg-[#fff7f7]"}`}
          >
            <h2 className="text-lg font-bold">
              {order.status === "APPROVED" ? "Order approved" : "Order rejected"}
            </h2>
            <p className="mt-1 text-sm">
              {order.status === "APPROVED"
                ? `Approved by ${session.user.name ?? "Admin"} on ${order.approvedAt?.toLocaleString() ?? "—"}. This order is now released for warehouse dispatch.`
                : `Rejected on ${order.rejectedAt?.toLocaleString() ?? "—"}. The Broker can correct and resubmit this order.`}
            </p>
            {order.status === "REJECTED" && order.rejectionReason && (
              <p className="mt-2 text-sm">
                <strong>Reason:</strong> {order.rejectionReason}
              </p>
            )}
          </section>
        )}
        <section className="overflow-hidden rounded-2xl border border-[#dce5df] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[580px] text-left text-sm">
              <thead className="bg-[#f2f6f3] text-xs uppercase tracking-wide text-[#65736b]">
                <tr>
                  <th className="p-4">Product</th>
                  <th className="p-4">Quantity</th>
                  <th className="p-4">Unit price</th>
                  <th className="p-4">Line total</th>
                  <th className="p-4">Dispatch balance</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-t border-[#e7ede9]">
                    <td className="p-4 font-semibold">{item.productName}</td>
                    <td className="p-4">
                      {item.quantity} {item.capturedUnit}
                    </td>
                    <td className="p-4">₹{item.capturedUnitPrice}</td>
                    <td className="p-4">₹{item.itemTotal}</td>
                    <td className="p-4">
                      {item.dispatchedQuantity} dispatched · {item.pendingQuantity} pending
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-[#dce5df] font-bold">
                <tr>
                  <td colSpan={3} className="p-4 text-right">
                    Order total
                  </td>
                  <td className="p-4">₹{order.totalAmount}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
        {order.status === "PENDING_APPROVAL" && (
          <OrderReviewActions orderId={id} reviewRevision={order.reviewRevision} />
        )}
        {order.status === "APPROVED" && (
          <OrderReplacementForm
            key={`${id}:${order.reviewRevision}:${JSON.stringify(
              items.map((item) => [item.id, item.quantity, item.dispatchedQuantity]),
            )}`}
            orderId={id}
            reviewRevision={order.reviewRevision}
            initialItems={items.map((item) => ({
              orderItemId: item.id,
              productName: item.productName,
              unit: item.capturedUnit,
              quantity: item.quantity,
              dispatched: item.dispatchedQuantity,
            }))}
          />
        )}
        {order.rejectionReason && (
          <section className="rounded-2xl border border-[#f0d7d7] bg-white p-5">
            <h3 className="font-bold">Rejection reason</h3>
            <p className="mt-2 text-sm">{order.rejectionReason}</p>
          </section>
        )}
        <section className="rounded-2xl border border-[#dce5df] bg-white p-5">
          <h3 className="text-lg font-bold">Decision history</h3>
          <ol className="mt-4 grid gap-3">
            {history.map((event, index) => (
              <li
                key={`${event.createdAt.toISOString()}-${index}`}
                className="border-l-2 border-[#176b47]/30 pl-4"
              >
                <p className="font-semibold">
                  {event.previousStatus.replaceAll("_", " ")} →{" "}
                  {event.newStatus.replaceAll("_", " ")}
                </p>
                <p className="mt-1 text-sm text-[#65736b]">
                  {event.actorName ?? "System"} · {event.createdAt.toLocaleString()}
                </p>
                {event.remarks && <p className="mt-1 text-sm">{event.remarks}</p>}
              </li>
            ))}
          </ol>
        </section>
        {replacements.map((record) => (
          <section key={record.id} className="rounded-2xl border border-[#dce5df] bg-white p-5">
            <h3 className="font-bold">Approved-order correction</h3>
            <p className="mt-1 text-sm text-[#65736b]">
              {record.createdAt.toLocaleString()} · {record.reason}
            </p>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <h4 className="text-sm font-semibold">Previous snapshot</h4>
                <pre className="mt-2 overflow-auto rounded-lg bg-[#f2f6f3] p-3 text-xs">
                  {JSON.stringify(JSON.parse(record.previousSnapshot), null, 2)}
                </pre>
              </div>
              <div>
                <h4 className="text-sm font-semibold">Replacement snapshot</h4>
                <pre className="mt-2 overflow-auto rounded-lg bg-[#f2f6f3] p-3 text-xs">
                  {JSON.stringify(JSON.parse(record.replacementSnapshot), null, 2)}
                </pre>
              </div>
            </div>
          </section>
        ))}
      </div>
    </AppShell>
  );
}
