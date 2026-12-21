import { auth } from "@/src/auth/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { AppShell } from "@/app/components/layout/AppShell";
import { WarehouseDispatchForm } from "@/app/components/warehouse/WarehouseDispatchForm";
import { db } from "@/src/db";
import { orderItems, orders, products } from "@/src/db/schema";

export default async function WarehouseDispatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "WAREHOUSE_SUPERVISOR")
    redirect(session.user.role === "ADMIN" ? "/admin" : "/broker");
  const { id } = await params;
  const [order] = await db
    .select({ id: orders.id, orderNumber: orders.orderNumber, status: orders.status })
    .from(orders)
    .where(eq(orders.id, id))
    .limit(1);
  if (!order || (order.status !== "APPROVED" && order.status !== "COMPLETED")) notFound();
  const items = await db
    .select({
      id: orderItems.id,
      productName: products.name,
      quantity: orderItems.quantity,
      capturedUnit: orderItems.capturedUnit,
      dispatchedQuantity: orderItems.dispatchedQuantity,
      pendingQuantity: orderItems.pendingQuantity,
    })
    .from(orderItems)
    .innerJoin(products, eq(orderItems.productId, products.id))
    .where(eq(orderItems.orderId, id));

  return (
    <AppShell
      title="Dispatch order"
      homeHref="/warehouse"
      userName={session.user.name ?? "Supervisor"}
      navigation={[
        { href: "/warehouse", label: "Dashboard" },
        { href: "/warehouse/dispatches", label: "Dispatch history" },
      ]}
    >
      <div className="grid gap-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#176b47]">
            {order.orderNumber ?? "Order"}
          </p>
          <h2 className="mt-1 text-3xl font-bold">Dispatch balance</h2>
          <Link
            href={`/warehouse/orders/${id}/history`}
            className="mt-3 inline-flex text-sm font-semibold text-[#176b47] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]"
          >
            View dispatch history
          </Link>
        </div>
        {order.status === "COMPLETED" ? (
          <p
            role="status"
            className="rounded-2xl border border-[#b9d7c6] bg-[#eef8f1] p-5 font-semibold"
          >
            This order is fully completed.
          </p>
        ) : (
          <WarehouseDispatchForm orderId={id} items={items} />
        )}
      </div>
    </AppShell>
  );
}
