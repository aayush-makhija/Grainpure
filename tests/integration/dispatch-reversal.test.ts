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
  reversalReferences,
  users,
  warehouseSupervisors,
} from "@/src/db/schema";
import { createDispatch } from "@/src/features/dispatches/dispatch-service";
import { reverseDispatch } from "@/src/features/dispatches/reversal-service";
import { approveOrder } from "@/src/features/orders/review-service";
import { submitDraftOrder } from "@/src/features/orders/order-service";

dotenv.config({ path: ".env.local" });
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (testDatabaseUrl) process.env.DATABASE_URL = testDatabaseUrl;

describe.skipIf(!testDatabaseUrl)("dispatch reversal database integration", () => {
  const suffix = crypto.randomUUID();
  let supervisorUserId = "";
  let otherSupervisorUserId = "";
  let adminUserId = "";
  let brokerUserId = "";
  let brokerId = "";
  let customerId = "";
  let productId = "";
  let orderId = "";
  let orderItemId = "";

  afterAll(async () => {
    if (!orderId) return;
    const records = await db
      .select({ id: dispatches.id })
      .from(dispatches)
      .where(eq(dispatches.orderId, orderId));
    const ids = records.map((record) => record.id);
    if (ids.length) {
      await db.delete(reversalReferences).where(inArray(reversalReferences.dispatchId, ids));
      await db
        .delete(reversalReferences)
        .where(inArray(reversalReferences.reversedDispatchId, ids));
      for (const id of ids) await db.delete(dispatchItems).where(eq(dispatchItems.dispatchId, id));
      await db.delete(dispatches).where(eq(dispatches.orderId, orderId));
    }
    await db.transaction(async (tx) => {
      await tx.delete(orderStatusHistory).where(eq(orderStatusHistory.orderId, orderId));
      await tx.execute(sql`select set_config('grainpure.allow_order_replacement', 'on', true)`);
      await tx.delete(orders).where(eq(orders.id, orderId));
    });
    if (customerId) await db.delete(customers).where(eq(customers.id, customerId));
    if (brokerId) await db.delete(brokers).where(eq(brokers.id, brokerId));
    if (brokerUserId) await db.delete(users).where(eq(users.id, brokerUserId));
    if (productId) await db.delete(products).where(eq(products.id, productId));
    if (supervisorUserId) {
      await db
        .delete(warehouseSupervisors)
        .where(eq(warehouseSupervisors.userId, supervisorUserId));
      await db.delete(users).where(eq(users.id, supervisorUserId));
    }
    if (otherSupervisorUserId) {
      await db
        .delete(warehouseSupervisors)
        .where(eq(warehouseSupervisors.userId, otherSupervisorUserId));
      await db.delete(users).where(eq(users.id, otherSupervisorUserId));
    }
    if (adminUserId) await db.delete(users).where(eq(users.id, adminUserId));
  });

  it("serializes competing final-quantity dispatches and restores pending on reversal", async () => {
    const [supervisor] = await db
      .insert(users)
      .values({
        name: "Dispatch integration",
        email: `dispatch-${suffix}@example.test`,
        role: "WAREHOUSE_SUPERVISOR",
      })
      .returning();
    supervisorUserId = supervisor.id;
    await db.insert(warehouseSupervisors).values({ userId: supervisor.id });
    const [otherSupervisor] = await db
      .insert(users)
      .values({
        name: "Other dispatch supervisor",
        email: `other-supervisor-${suffix}@example.test`,
        role: "WAREHOUSE_SUPERVISOR",
      })
      .returning();
    otherSupervisorUserId = otherSupervisor.id;
    await db.insert(warehouseSupervisors).values({ userId: otherSupervisor.id });
    const [admin] = await db
      .insert(users)
      .values({ name: "Dispatch admin", email: `admin-${suffix}@example.test`, role: "ADMIN" })
      .returning();
    adminUserId = admin.id;
    const [brokerUser] = await db
      .insert(users)
      .values({
        name: "Broker integration",
        email: `broker-${suffix}@example.test`,
        role: "BROKER",
      })
      .returning();
    brokerUserId = brokerUser.id;
    const [broker] = await db.insert(brokers).values({ userId: brokerUser.id }).returning();
    brokerId = broker.id;
    const [customer] = await db
      .insert(customers)
      .values({ brokerId: broker.id, name: "Dispatch integration customer" })
      .returning();
    customerId = customer.id;
    const [product] = await db
      .insert(products)
      .values({ name: `Dispatch integration ${suffix}`, unit: "KG", unitPrice: "1.00" })
      .returning();
    productId = product.id;
    const [order] = await db
      .insert(orders)
      .values({ brokerId: broker.id, customerId: customer.id, status: "DRAFT" })
      .returning();
    orderId = order.id;
    const [orderItem] = await db
      .insert(orderItems)
      .values({
        orderId: order.id,
        productId: product.id,
        quantity: "5",
        capturedUnitPrice: "1.00",
        capturedUnit: "KG",
        itemTotal: "5.00",
        dispatchedQuantity: "0",
        pendingQuantity: "5",
      })
      .returning();
    orderItemId = orderItem.id;

    const submittedOrder = await submitDraftOrder(order.id, broker.id, order.reviewRevision);
    if (!submittedOrder) throw new Error("Test order could not be submitted");
    await approveOrder(order.id, adminUserId, submittedOrder.reviewRevision);

    const attempts = await Promise.allSettled(
      [1, 2].map(() =>
        createDispatch({
          orderId,
          actorId: supervisor.id,
          items: [{ orderItemId, quantity: 5, unit: "KG" }],
        }),
      ),
    );
    const succeeded = attempts.filter((attempt) => attempt.status === "fulfilled");
    const failed = attempts.filter((attempt) => attempt.status === "rejected");
    expect(succeeded).toHaveLength(1);
    expect(failed).toHaveLength(1);
    const dispatch = succeeded[0];
    if (dispatch.status !== "fulfilled" || !dispatch.value)
      throw new Error("Dispatch was not recorded");

    await expect(
      reverseDispatch({
        dispatchId: dispatch.value.id,
        actorId: otherSupervisor.id,
        actorRole: "WAREHOUSE_SUPERVISOR",
        reason: "Attempt unauthorized correction",
      }),
    ).rejects.toThrow("PERMISSION_DENIED");

    const [completedOrderItem] = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.id, orderItemId));
    const [completedOrder] = await db.select().from(orders).where(eq(orders.id, orderId));
    expect(completedOrderItem.pendingQuantity).toBe("0.000");
    expect(completedOrder.status).toBe("COMPLETED");

    const reversal = await reverseDispatch({
      dispatchId: dispatch.value.id,
      actorId: supervisor.id,
      actorRole: "WAREHOUSE_SUPERVISOR",
      reason: "Correct the test dispatch",
    });
    expect(reversal).toBeTruthy();
    const [restoredItem] = await db.select().from(orderItems).where(eq(orderItems.id, orderItemId));
    const [restoredOrder] = await db.select().from(orders).where(eq(orders.id, orderId));
    expect(restoredItem.dispatchedQuantity).toBe("0.000");
    expect(restoredItem.pendingQuantity).toBe("5.000");
    expect(restoredOrder.status).toBe("APPROVED");
    await expect(
      reverseDispatch({
        dispatchId: dispatch.value.id,
        actorId: supervisor.id,
        actorRole: "WAREHOUSE_SUPERVISOR",
        reason: "Duplicate correction",
      }),
    ).rejects.toThrow("ALREADY_REVERSED");
  }, 30_000);
});
