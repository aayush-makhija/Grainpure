import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/src/db";
import { orderItems, orders } from "@/src/db/schema";
import { getActiveProducts } from "@/src/features/products/product-selection";

export function calculateOrderLine(input: { quantity: number; capturedUnitPrice: number }) {
  const itemTotal =
    Math.round((input.quantity * input.capturedUnitPrice + Number.EPSILON) * 100) / 100;
  return { quantity: input.quantity, capturedUnitPrice: input.capturedUnitPrice, itemTotal };
}

export function calculateOrderTotal(totals: number[]) {
  return Math.round((totals.reduce((sum, value) => sum + value, 0) + Number.EPSILON) * 100) / 100;
}

export function validateOrderItems(
  items: Array<{ quantity: number; unit: string; productUnit: string }>,
) {
  return (
    items.length > 0 && items.every((item) => item.quantity > 0 && item.unit === item.productUnit)
  );
}

export function canBrokerMutateOrder(
  status: string,
  ownerBrokerId: string,
  actingBrokerId: string,
) {
  return (
    ownerBrokerId === actingBrokerId && ["DRAFT", "REJECTED", "PENDING_APPROVAL"].includes(status)
  );
}

export type OrderItemInput = { productId: string; quantity: number };

export async function createDraftOrder(input: {
  brokerId: string;
  customerId: string;
  items: OrderItemInput[];
}) {
  if (input.items.length === 0) throw new Error("Order must contain at least one item");
  const activeProducts = await getActiveProducts(input.items.map((item) => item.productId));
  const productsById = new Map(activeProducts.map((product) => [product.id, product]));
  const captured: Array<{
    productId: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    itemTotal: number;
  }> = [];
  for (const item of input.items) {
    const product = productsById.get(item.productId);
    if (!product) throw new Error("One or more products are inactive or unavailable");
    if (!Number.isFinite(item.quantity) || item.quantity <= 0)
      throw new Error("Item quantities must be positive");
    const line = calculateOrderLine({
      quantity: item.quantity,
      capturedUnitPrice: Number(product.unitPrice),
    });
    captured.push({
      productId: item.productId,
      quantity: item.quantity,
      unit: product.unit,
      unitPrice: line.capturedUnitPrice,
      itemTotal: line.itemTotal,
    });
  }
  if (
    !validateOrderItems(
      captured.map((item) => ({
        quantity: item.quantity,
        unit: item.unit,
        productUnit: item.unit,
      })),
    )
  ) {
    throw new Error("Order items are invalid");
  }
  const total = calculateOrderTotal(captured.map((item) => item.itemTotal));

  return db.transaction(async (tx) => {
    const [order] = await tx
      .insert(orders)
      .values({
        brokerId: input.brokerId,
        customerId: input.customerId,
        status: "DRAFT",
        totalAmount: total.toFixed(2),
      })
      .returning();
    await tx.insert(orderItems).values(
      captured.map((item) => ({
        orderId: order.id,
        productId: item.productId,
        quantity: item.quantity.toFixed(3),
        capturedUnitPrice: item.unitPrice.toFixed(2),
        capturedUnit: item.unit,
        itemTotal: item.itemTotal.toFixed(2),
        dispatchedQuantity: "0",
        pendingQuantity: item.quantity.toFixed(3),
      })),
    );
    return order;
  });
}

export async function getOwnedOrder(orderId: string, brokerId: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.brokerId, brokerId)))
    .limit(1);
  return order ?? null;
}

export async function submitDraftOrder(orderId: string, brokerId: string) {
  const order = await getOwnedOrder(orderId, brokerId);
  if (!order) return null;
  if (!["DRAFT", "REJECTED"].includes(order.status)) throw new Error("INVALID_STATE");
  const [items] = await db
    .select({ id: orderItems.id })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));
  if (!items) throw new Error("VALIDATION_ERROR");
  const [updated] = await db
    .update(orders)
    .set({
      status: "PENDING_APPROVAL",
      orderNumber: sql`nextval('order_number_seq')::text`,
      submittedAt: new Date(),
      rejectionReason: null,
      rejectedAt: null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(orders.id, orderId),
        eq(orders.brokerId, brokerId),
        inArray(orders.status, ["DRAFT", "REJECTED"]),
      ),
    )
    .returning();
  if (!updated) throw new Error("INVALID_STATE");
  return updated;
}

export async function cancelPendingOrder(orderId: string, brokerId: string) {
  const order = await getOwnedOrder(orderId, brokerId);
  if (!order) return null;
  if (order.status !== "PENDING_APPROVAL") throw new Error("INVALID_STATE");
  const [updated] = await db
    .update(orders)
    .set({ status: "CANCELLED", cancelledAt: new Date(), updatedAt: new Date() })
    .where(eq(orders.id, orderId))
    .returning();
  return updated;
}

export async function updateDraftOrder(
  orderId: string,
  brokerId: string,
  customerId: string,
  items: OrderItemInput[],
) {
  const order = await getOwnedOrder(orderId, brokerId);
  if (!order) return null;
  if (!["DRAFT", "REJECTED", "PENDING_APPROVAL"].includes(order.status))
    throw new Error("INVALID_STATE");
  await db.delete(orderItems).where(eq(orderItems.orderId, orderId));
  const replacement = await createDraftOrder({ brokerId, customerId, items });
  await db.delete(orders).where(eq(orders.id, orderId));
  return replacement;
}
