import { eq, inArray, sql } from "drizzle-orm";
import dotenv from "dotenv";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/src/db";
import {
  brokers,
  customers,
  dispatchItems,
  dispatches,
  orderItems,
  orders,
  orderStatusHistory,
  products,
  users,
  warehouseSupervisors,
} from "@/src/db/schema";
import { createDispatch } from "@/src/features/dispatches/dispatch-service";
import { approveOrder } from "@/src/features/orders/review-service";
import { submitDraftOrder } from "@/src/features/orders/order-service";

dotenv.config({ path: ".env.local" });
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (testDatabaseUrl) process.env.DATABASE_URL = testDatabaseUrl;

describe.skipIf(!testDatabaseUrl)("dispatch concurrency integration", () => {
  const suffix = crypto.randomUUID();
  let actorId = "";
  let adminUserId = "";
  let brokerUserId = "";
  let brokerId = "";
  let customerId = "";
  let productId = "";
  let orderId = "";

  afterAll(async () => {
    if (orderId) {
      const ids = (
        await db
          .select({ id: dispatches.id })
          .from(dispatches)
          .where(eq(dispatches.orderId, orderId))
      ).map((row) => row.id);
      if (ids.length) {
        await db.delete(dispatchItems).where(inArray(dispatchItems.dispatchId, ids));
        await db.delete(dispatches).where(eq(dispatches.orderId, orderId));
      }
      await db.transaction(async (tx) => {
        await tx.delete(orderStatusHistory).where(eq(orderStatusHistory.orderId, orderId));
        await tx.execute(sql`select set_config('grainpure.allow_order_replacement', 'on', true)`);
        await tx.delete(orders).where(eq(orders.id, orderId));
      });
    }
    if (customerId) await db.delete(customers).where(eq(customers.id, customerId));
    if (brokerId) await db.delete(brokers).where(eq(brokers.id, brokerId));
    if (productId) await db.delete(products).where(eq(products.id, productId));
    if (brokerUserId) await db.delete(users).where(eq(users.id, brokerUserId));
    if (actorId) {
      await db.delete(warehouseSupervisors).where(eq(warehouseSupervisors.userId, actorId));
      await db.delete(users).where(eq(users.id, actorId));
    }
    if (adminUserId) await db.delete(users).where(eq(users.id, adminUserId));
  });

  it("allows only one transaction to reserve the final pending quantity", async () => {
    const [supervisor] = await db
      .insert(users)
      .values({
        name: "Concurrent supervisor",
        email: `dispatch-${suffix}@example.test`,
        role: "WAREHOUSE_SUPERVISOR",
      })
      .returning();
    actorId = supervisor.id;
    await db.insert(warehouseSupervisors).values({ userId: actorId });
    const [admin] = await db
      .insert(users)
      .values({ name: "Concurrency admin", email: `admin-${suffix}@example.test`, role: "ADMIN" })
      .returning();
    adminUserId = admin.id;
    const [brokerUser] = await db
      .insert(users)
      .values({ name: "Concurrent broker", email: `broker-${suffix}@example.test`, role: "BROKER" })
      .returning();
    brokerUserId = brokerUser.id;
    const [broker] = await db.insert(brokers).values({ userId: brokerUserId }).returning();
    brokerId = broker.id;
    const [customer] = await db
      .insert(customers)
      .values({ brokerId, name: "Concurrency test" })
      .returning();
    customerId = customer.id;
    const [product] = await db
      .insert(products)
      .values({ name: `Concurrency ${suffix}`, unit: "KG", unitPrice: "1.00" })
      .returning();
    productId = product.id;
    const [order] = await db
      .insert(orders)
      .values({ brokerId, customerId, status: "DRAFT" })
      .returning();
    orderId = order.id;
    const [item] = await db
      .insert(orderItems)
      .values({
        orderId,
        productId,
        quantity: "8",
        capturedUnitPrice: "1.00",
        capturedUnit: "KG",
        itemTotal: "8.00",
        dispatchedQuantity: "3",
        pendingQuantity: "5",
      })
      .returning();

    const submittedOrder = await submitDraftOrder(order.id, brokerId, order.reviewRevision);
    if (!submittedOrder) throw new Error("Test order could not be submitted");
    await approveOrder(order.id, adminUserId, submittedOrder.reviewRevision);

    const results = await Promise.allSettled(
      [1, 2].map(() =>
        createDispatch({
          orderId,
          actorId,
          items: [{ orderItemId: item.id, quantity: 5, unit: "KG" }],
        }),
      ),
    );
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
    const [stored] = await db.select().from(orderItems).where(eq(orderItems.id, item.id));
    expect(stored.dispatchedQuantity).toBe("8.000");
    expect(stored.pendingQuantity).toBe("0.000");
  }, 30_000);
});
