import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { AppShell } from "@/app/components/layout/AppShell";
import { OrderReviewActions } from "@/app/components/admin/OrderReviewActions";
import { OrderReplacementForm } from "@/app/components/admin/OrderReplacementForm";
import { auth } from "@/src/auth/auth";
import { db } from "@/src/db";
import {
  brokers,
  customers,
  dispatchItems,
  dispatches,
  orderItems,
  orderStatusHistory,
  orders,
  products,
  replacementRecords,
  reversalReferences,
  users,
} from "@/src/db/schema";

const statusDescriptions = {
  DRAFT: {
    title: "Draft",
    detail: "This order has not been submitted for review yet.",
    tone: "border-[#dce5df] bg-white",
  },
  PENDING_APPROVAL: {
    title: "Awaiting your review",
    detail:
      "Check the items and quantities below, then approve the order or return it to the Broker for changes.",
    tone: "border-[#e9d4a8] bg-[#fff8e8]",
  },
  APPROVED: {
    title: "Approved · waiting for dispatch",
    detail:
      "The Warehouse can dispatch this order. You can track dispatched and remaining quantities below.",
    tone: "border-[#b9d7c6] bg-[#eef8f1]",
  },
  REJECTED: {
    title: "Returned to the Broker",
    detail: "The Broker can correct the order and submit it for review again.",
    tone: "border-[#f0d7d7] bg-[#fff7f7]",
  },
  CANCELLED: {
    title: "Cancelled",
    detail: "This order is closed and will not be sent for dispatch.",
    tone: "border-[#dce5df] bg-white",
  },
  COMPLETED: {
    title: "Completed · fully dispatched",
    detail:
      "Every ordered quantity has been dispatched. Review the dispatch activity below for the full record.",
    tone: "border-[#b9d7c6] bg-[#eef8f1]",
  },
} as const;

function SnapshotItems({
  snapshot,
  productNames,
}: {
  snapshot: string;
  productNames: Map<string, { name: string; unit: string }>;
}) {
  const rows = JSON.parse(snapshot) as Array<{
    orderItemId: string;
    quantity: string;
    dispatchedQuantity: string;
    pendingQuantity: string;
    capturedUnit: string;
  }>;

  return (
    <ul className="mt-2 grid gap-2">
      {rows.map((row) => {
        const product = productNames.get(row.orderItemId);
        return (
          <li key={row.orderItemId} className="rounded-lg bg-[#f2f6f3] p-3 text-sm">
            <p className="font-semibold">{product?.name ?? "Order item"}</p>
            <p className="mt-1 text-[#65736b]">
              Ordered {row.quantity} {product?.unit ?? row.capturedUnit} · Dispatched{" "}
              {row.dispatchedQuantity} {product?.unit ?? row.capturedUnit} · Remaining{" "}
              {row.pendingQuantity} {product?.unit ?? row.capturedUnit}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function shortStatus(status: string) {
  const labels: Record<string, string> = {
    DRAFT: "Draft",
    PENDING_APPROVAL: "Awaiting review",
    APPROVED: "Approved",
    REJECTED: "Returned to Broker",
    CANCELLED: "Cancelled",
    COMPLETED: "Completed",
  };
  return labels[status] ?? status;
}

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
  const [reviewRows, history, replacements, dispatchRows, reversalRows] = await Promise.all([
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
    db
      .select({
        id: dispatches.id,
        dispatchNumber: dispatches.dispatchNumber,
        kind: dispatches.kind,
        dispatchedAt: dispatches.dispatchedAt,
        remarks: dispatches.remarks,
        correctionReason: dispatches.correctionReason,
        quantity: dispatchItems.quantity,
        productName: products.name,
      })
      .from(dispatches)
      .leftJoin(dispatchItems, eq(dispatchItems.dispatchId, dispatches.id))
      .leftJoin(orderItems, eq(dispatchItems.orderItemId, orderItems.id))
      .leftJoin(products, eq(orderItems.productId, products.id))
      .where(eq(dispatches.orderId, id))
      .orderBy(desc(dispatches.dispatchedAt)),
    db
      .select({
        reversedDispatchId: reversalReferences.reversedDispatchId,
        reversalDispatchId: reversalReferences.dispatchId,
        reason: reversalReferences.reason,
      })
      .from(reversalReferences)
      .innerJoin(dispatches, eq(reversalReferences.dispatchId, dispatches.id))
      .where(eq(dispatches.orderId, id)),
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
  const dispatchHistory = [...new Map(dispatchRows.map((row) => [row.id, row])).values()].map(
    (record) => ({
      ...record,
      items: dispatchRows
        .filter((row) => row.id === record.id && row.quantity !== null)
        .map((row) => ({ productName: row.productName ?? "Order item", quantity: row.quantity! })),
      reverses: reversalRows.find((reversal) => reversal.reversalDispatchId === record.id) ?? null,
      reversedBy:
        reversalRows.find((reversal) => reversal.reversedDispatchId === record.id) ?? null,
    }),
  );
  const progress = {
    dispatchedItems: items.filter((item) => Number(item.dispatchedQuantity) > 0).length,
    pendingItems: items.filter((item) => Number(item.pendingQuantity) > 0).length,
  };
  const productNames = new Map(
    items.map((item) => [item.id, { name: item.productName, unit: item.capturedUnit }]),
  );
  const statusSummary =
    order.status === "APPROVED" && progress.dispatchedItems > 0
      ? {
          title: "Dispatch in progress",
          detail:
            "Some quantities have been dispatched. The Warehouse can continue with the quantities still remaining.",
          tone: "border-[#e9d4a8] bg-[#fff8e8]",
        }
      : statusDescriptions[order.status];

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
            <span className="rounded-full bg-[#f2f6f3] px-3 py-1 text-sm font-semibold text-[#405148]">
              Status: {statusSummary.title}
            </span>
          </div>
        </div>
        <section className={`rounded-2xl border p-5 ${statusSummary.tone}`}>
          <p className="text-xs font-bold uppercase tracking-wide text-[#65736b]">
            Current order status
          </p>
          <h2 className="mt-1 text-xl font-bold">{statusSummary.title}</h2>
          <p className="mt-2 text-sm leading-6 text-[#405148]">{statusSummary.detail}</p>
          {order.status === "APPROVED" && (
            <p className="mt-2 text-sm font-semibold text-[#176b47]">
              Dispatches started for {progress.dispatchedItems} of {items.length} product lines ·{" "}
              {progress.pendingItems} product lines still have quantities to send.
            </p>
          )}
          {order.status === "APPROVED" && order.approvedAt && (
            <p className="mt-2 text-xs text-[#65736b]">
              Approved {order.approvedAt.toLocaleString()}
            </p>
          )}
          {order.status === "REJECTED" && order.rejectionReason && (
            <p className="mt-2 text-sm">
              <strong>Reason sent to Broker:</strong> {order.rejectionReason}
            </p>
          )}
        </section>
        <section className="overflow-hidden rounded-2xl border border-[#dce5df] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[580px] text-left text-sm">
              <thead className="bg-[#f2f6f3] text-xs uppercase tracking-wide text-[#65736b]">
                <tr>
                  <th className="p-4">Product</th>
                  <th className="p-4">Ordered quantity</th>
                  <th className="p-4">Unit price</th>
                  <th className="p-4">Line total</th>
                  <th className="p-4">Dispatch progress</th>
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
                      {item.dispatchedQuantity} {item.capturedUnit} dispatched ·{" "}
                      {item.pendingQuantity} {item.capturedUnit} remaining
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
        <section className="grid gap-4 rounded-2xl border border-[#dce5df] bg-white p-5">
          <div>
            <h2 className="text-lg font-bold">Dispatch activity</h2>
            <p className="mt-1 text-sm text-[#65736b]">
              Every warehouse dispatch and reversal is listed here. Reversals remain in the record
              and restore the reversed amount to the remaining balance.
            </p>
          </div>
          {dispatchHistory.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#cbd8cf] p-5 text-sm text-[#65736b]">
              No dispatches have been recorded for this order yet.
            </p>
          ) : (
            <ol className="grid gap-3">
              {dispatchHistory.map((record) => {
                const reversedByRecord = dispatchHistory.find(
                  (candidate) => candidate.id === record.reversedBy?.reversalDispatchId,
                );
                const originalRecord = dispatchHistory.find(
                  (candidate) => candidate.id === record.reverses?.reversedDispatchId,
                );
                return (
                  <li key={record.id} className="rounded-xl border border-[#e7ede9] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold">
                        {record.kind === "REVERSAL" ? "Dispatch reversal" : "Warehouse dispatch"}
                      </h3>
                      <span className="rounded-full bg-[#f2f6f3] px-3 py-1 text-xs font-bold">
                        {record.dispatchNumber}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-[#65736b]">
                      {record.dispatchedAt.toLocaleString()}
                    </p>
                    {record.items.length > 0 && (
                      <ul className="mt-3 grid gap-1 text-sm">
                        {record.items.map((item, index) => (
                          <li key={`${record.id}-${index}`}>
                            {item.productName}: {item.quantity}{" "}
                            {record.kind === "REVERSAL"
                              ? "returned to remaining quantity"
                              : "dispatched"}
                          </li>
                        ))}
                      </ul>
                    )}
                    {record.kind === "REVERSAL" && originalRecord && (
                      <p className="mt-2 text-sm text-[#65736b]">
                        Reverses dispatch {originalRecord.dispatchNumber}.
                      </p>
                    )}
                    {record.reversedBy && (
                      <p className="mt-2 text-sm font-semibold text-[#805716]">
                        This dispatch was reversed by{" "}
                        {reversedByRecord?.dispatchNumber ?? "a later reversal"}.
                      </p>
                    )}
                    {(record.correctionReason || record.remarks || record.reverses?.reason) && (
                      <p className="mt-2 text-sm text-[#65736b]">
                        <strong>Reason or remarks:</strong>{" "}
                        {record.reverses?.reason ?? record.correctionReason ?? record.remarks}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </section>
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
              originalQuantity: item.quantity,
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
                  {shortStatus(event.previousStatus)} → {shortStatus(event.newStatus)}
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
            <h3 className="font-bold">Quantity correction history</h3>
            <p className="mt-1 text-sm text-[#65736b]">
              {record.createdAt.toLocaleString()} · {record.reason}
            </p>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <h4 className="text-sm font-semibold">Previous snapshot</h4>
                <SnapshotItems snapshot={record.previousSnapshot} productNames={productNames} />
              </div>
              <div>
                <h4 className="text-sm font-semibold">Replacement snapshot</h4>
                <SnapshotItems snapshot={record.replacementSnapshot} productNames={productNames} />
              </div>
            </div>
          </section>
        ))}
      </div>
    </AppShell>
  );
}
