import { and, eq, inArray, sql } from "drizzle-orm";
import { db, type DatabaseTransaction } from "@/src/db";
import { orderItems, orders } from "@/src/db/schema";
import { getActiveProducts, type ControlledUnit } from "@/src/features/products/product-selection";
import { getDailyPrice } from "@/src/features/products/daily-price-service";
import {
  assertOrderTransition,
  assertReviewRevision,
} from "@/src/features/orders/order-transitions";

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

export function assertBrokerOrderEditable(status: string) {
  if (status === "APPROVED" || status === "COMPLETED") throw new Error("INVALID_STATE");
}

export type OrderItemInput = {
  productId: string;
  quantity: number;
  unit?: ControlledUnit;
};

export function normalizeOrderQuantity(quantity: number) {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new Error("Item quantities must be positive whole numbers");
  }
  return quantity;
}

export async function resolveEditedUnitPrice(input: {
  productId: string;
  existingCapturedUnit?: string;
  selectedUnit: ControlledUnit;
  existingCapturedUnitPrice?: string;
  transaction: DatabaseTransaction;
}) {
  if (input.existingCapturedUnit === input.selectedUnit) {
    return Number(input.existingCapturedUnitPrice);
  }
  return Number(
    (await getDailyPrice(input.productId, input.selectedUnit, undefined, input.transaction))
      ?.unitPrice ?? NaN,
  );
}

export function validateUniqueOrderItems(items: OrderItemInput[]) {
  return new Set(items.map((item) => item.productId)).size === items.length;
}

export async function createDraftOrder(input: {
  brokerId: string;
  customerId: string;
  items: OrderItemInput[];
  tx?: DatabaseTransaction;
}) {
  if (input.items.length === 0) throw new Error("Order must contain at least one item");
  if (!validateUniqueOrderItems(input.items)) {
    throw new Error("Duplicate product lines are not allowed");
  }
  const activeProducts = await getActiveProducts(
    input.items.map((item) => item.productId),
    input.tx,
  );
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
    const quantity = normalizeOrderQuantity(item.quantity);
    const selectedUnit = item.unit ?? (product.unit as ControlledUnit);
    const line = calculateOrderLine({
      quantity,
      capturedUnitPrice: Number(
        (await getDailyPrice(item.productId, selectedUnit, undefined, input.tx ?? db))?.unitPrice ??
          NaN,
      ),
    });
    if (!Number.isFinite(line.capturedUnitPrice))
      throw new Error("No price is set for this product today");
    captured.push({
      productId: item.productId,
      quantity,
      unit: selectedUnit,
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

  const execute = async (transaction: DatabaseTransaction) => {
    const [order] = await transaction
      .insert(orders)
      .values({
        brokerId: input.brokerId,
        customerId: input.customerId,
        status: "DRAFT",
        totalAmount: total.toFixed(2),
      })
      .returning();
    await transaction.insert(orderItems).values(
      captured.map((item) => ({
        orderId: order.id,
        productId: item.productId,
        quantity: item.quantity.toFixed(0),
        capturedUnitPrice: item.unitPrice.toFixed(2),
        capturedUnit: item.unit,
        itemTotal: item.itemTotal.toFixed(2),
        dispatchedQuantity: "0",
        pendingQuantity: item.quantity.toFixed(0),
      })),
    );
    return order;
  };

  return input.tx ? execute(input.tx) : db.transaction(execute);
}

export async function getOwnedOrder(
  orderId: string,
  brokerId: string,
  client: typeof db | DatabaseTransaction = db,
) {
  const [order] = await client
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.brokerId, brokerId)))
    .limit(1);
  return order ?? null;
}

export async function submitDraftOrder(
  orderId: string,
  brokerId: string,
  expectedRevision: number,
  tx: DatabaseTransaction | typeof db = db,
) {
  const order = await getOwnedOrder(orderId, brokerId, tx);
  if (!order) return null;
  assertReviewRevision(order.reviewRevision, expectedRevision);
  assertOrderTransition(order.status, "PENDING_APPROVAL");
  const [items] = await tx
    .select({ id: orderItems.id })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));
  if (!items) throw new Error("VALIDATION_ERROR");
  const [updated] = await tx
    .update(orders)
    .set({
      status: "PENDING_APPROVAL",
      reviewRevision: sql`${orders.reviewRevision} + 1`,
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
        eq(orders.reviewRevision, expectedRevision),
      ),
    )
    .returning();
  if (!updated) throw new Error("STALE_REVIEW");
  return updated;
}

export async function cancelPendingOrder(
  orderId: string,
  brokerId: string,
  expectedRevision: number,
  tx: DatabaseTransaction | typeof db = db,
) {
  const execute = async (transaction: DatabaseTransaction) => {
    const [order] = await transaction
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.brokerId, brokerId)))
      .limit(1)
      .for("update");
    if (!order) return null;
    assertReviewRevision(order.reviewRevision, expectedRevision);
    assertOrderTransition(order.status, "CANCELLED");
    const [updated] = await transaction
      .update(orders)
      .set({ status: "CANCELLED", cancelledAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(orders.id, orderId),
          eq(orders.brokerId, brokerId),
          eq(orders.status, "PENDING_APPROVAL"),
          eq(orders.reviewRevision, expectedRevision),
        ),
      )
      .returning();
    if (!updated) throw new Error("INVALID_STATE");
    return updated;
  };

  return tx === db ? db.transaction(execute) : execute(tx as DatabaseTransaction);
}

export async function updateDraftOrder(
  orderId: string,
  brokerId: string,
  customerId: string | undefined,
  items: OrderItemInput[],
  tx: DatabaseTransaction | typeof db = db,
) {
  const execute = async (transaction: DatabaseTransaction) => {
    const [order] = await transaction
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.brokerId, brokerId)))
      .limit(1)
      .for("update");
    if (!order) return null;
    assertBrokerOrderEditable(order.status);
    if (items.length === 0) throw new Error("VALIDATION_ERROR");
    if (!validateUniqueOrderItems(items)) {
      throw new Error("Duplicate product lines are not allowed");
    }

    const existingItems = await transaction
      .select({
        id: orderItems.id,
        productId: orderItems.productId,
        capturedUnitPrice: orderItems.capturedUnitPrice,
        capturedUnit: orderItems.capturedUnit,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));
    const existingByProductId = new Map(existingItems.map((item) => [item.productId, item]));
    const newProductIds = items
      .filter((item) => !existingByProductId.has(item.productId))
      .map((item) => item.productId);
    const activeProducts = newProductIds.length
      ? await getActiveProducts(newProductIds, transaction)
      : [];
    const productsById = new Map(activeProducts.map((product) => [product.id, product]));
    const captured = await Promise.all(
      items.map(async (item) => {
        const existing = existingByProductId.get(item.productId);
        const product = existing ? null : productsById.get(item.productId);
        if (!existing && !product)
          throw new Error("One or more products are inactive or unavailable");
        const quantity = normalizeOrderQuantity(item.quantity);
        const unit = (item.unit ?? existing?.capturedUnit ?? product!.unit) as ControlledUnit;
        const unitPrice = await resolveEditedUnitPrice({
          productId: item.productId,
          existingCapturedUnit: existing?.capturedUnit,
          selectedUnit: unit,
          existingCapturedUnitPrice: existing?.capturedUnitPrice,
          transaction,
        });
        if (!Number.isFinite(unitPrice)) throw new Error("No price is set for this product today");
        const line = calculateOrderLine({
          quantity,
          capturedUnitPrice: unitPrice,
        });
        return {
          productId: item.productId,
          quantity,
          unit,
          unitPrice: line.capturedUnitPrice,
          itemTotal: line.itemTotal,
        };
      }),
    );

    const total = calculateOrderTotal(captured.map((item) => item.itemTotal));
    const [updated] = await transaction
      .update(orders)
      .set({
        ...(customerId ? { customerId } : {}),
        reviewRevision: sql`${orders.reviewRevision} + 1`,
        totalAmount: total.toFixed(2),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(orders.id, orderId),
          eq(orders.brokerId, brokerId),
          inArray(orders.status, ["DRAFT", "REJECTED", "PENDING_APPROVAL"]),
        ),
      )
      .returning();
    if (!updated) throw new Error("INVALID_STATE");

    for (const item of captured) {
      const existing = existingByProductId.get(item.productId);
      const values = {
        quantity: item.quantity.toFixed(0),
        capturedUnitPrice: item.unitPrice.toFixed(2),
        capturedUnit: item.unit,
        itemTotal: item.itemTotal.toFixed(2),
        pendingQuantity: item.quantity.toFixed(0),
        updatedAt: new Date(),
      };

      if (existing) {
        await transaction.update(orderItems).set(values).where(eq(orderItems.id, existing.id));
        existingByProductId.delete(item.productId);
      } else {
        await transaction.insert(orderItems).values({
          orderId,
          productId: item.productId,
          ...values,
          dispatchedQuantity: "0",
        });
      }
    }

    const removedItemIds = [...existingByProductId.values()].map((item) => item.id);
    if (removedItemIds.length > 0) {
      await transaction
        .delete(orderItems)
        .where(and(eq(orderItems.orderId, orderId), inArray(orderItems.id, removedItemIds)));
    }
    return updated;
  };

  return tx === db ? db.transaction(execute) : execute(tx as DatabaseTransaction);
}
