import { and, eq, inArray, sql } from "drizzle-orm";
import dotenv from "dotenv";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/src/db";
import {
  auditEvents,
  brokers,
  customers,
  dispatchItems,
  dispatches,
  orderItems,
  orders,
  products,
  replacementRecords,
  users,
  warehouseSupervisors,
} from "@/src/db/schema";
import { replaceApprovedOrder } from "@/src/features/orders/replacement-service";

dotenv.config({ path: ".env.local" });
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (testDatabaseUrl) process.env.DATABASE_URL = testDatabaseUrl;

describe.skipIf(!testDatabaseUrl)("Admin approved-order replacement integration", () => {
  const suffix = crypto.randomUUID();
  let adminUserId = "";
  let supervisorUserId = "";
  let supervisorId = "";
  let brokerUserId = "";
  let brokerId = "";
  let customerId = "";
  let productId = "";
  let orderId = "";
  let orderItemId = "";
  let dispatchId = "";
  let replacementId = "";

  afterAll(async () => {
    if (orderId) {
      await db.delete(auditEvents).where(eq(auditEvents.entityId, orderId));
      await db.delete(replacementRecords).where(eq(replacementRecords.orderId, orderId));
      if (dispatchId) {
        await db.delete(dispatchItems).where(eq(dispatchItems.dispatchId, dispatchId));
        await db.delete(dispatches).where(eq(dispatches.id, dispatchId));
      }
      await db.transaction(async (tx) => {
        await tx.execute(sql`select set_config('grainpure.allow_order_replacement', 'on', true)`);
        await tx.delete(orders).where(eq(orders.id, orderId));
      });
    }
    if (customerId) await db.delete(customers).where(eq(customers.id, customerId));
    if (brokerId) await db.delete(brokers).where(eq(brokers.id, brokerId));
    if (brokerUserId) await db.delete(users).where(eq(users.id, brokerUserId));
    if (adminUserId) await db.delete(users).where(eq(users.id, adminUserId));
    if (supervisorId)
      await db.delete(warehouseSupervisors).where(eq(warehouseSupervisors.id, supervisorId));
    if (supervisorUserId) await db.delete(users).where(eq(users.id, supervisorUserId));
    if (productId) await db.delete(products).where(eq(products.id, productId));
  });

  it("preserves original identity and dispatch evidence while recording replacement snapshots", async () => {
    const [admin] = await db
      .insert(users)
      .values({
        name: "Replacement Admin",
        email: `replacement-admin-${suffix}@example.test`,
        role: "ADMIN",
      })
      .returning();
    adminUserId = admin.id;
    const [supervisorUser] = await db
      .insert(users)
      .values({
        name: "Replacement Supervisor",
        email: `replacement-supervisor-${suffix}@example.test`,
        role: "WAREHOUSE_SUPERVISOR",
      })
      .returning();
    supervisorUserId = supervisorUser.id;
    const [supervisor] = await db
      .insert(warehouseSupervisors)
      .values({ userId: supervisorUser.id })
      .returning();
    supervisorId = supervisor.id;
    const [brokerUser] = await db
      .insert(users)
      .values({
        name: "Replacement Broker",
        email: `replacement-broker-${suffix}@example.test`,
        role: "BROKER",
      })
      .returning();
    brokerUserId = brokerUser.id;
    const [broker] = await db.insert(brokers).values({ userId: brokerUser.id }).returning();
    brokerId = broker.id;
    const [customer] = await db
      .insert(customers)
      .values({ brokerId, name: "Replacement Customer" })
      .returning();
    customerId = customer.id;
    const [product] = await db
      .insert(products)
      .values({ name: `Replacement Product ${suffix}`, unit: "KG", unitPrice: "10.00" })
      .returning();
    productId = product.id;
    const { order, item } = await db.transaction(async (tx) => {
      const [createdOrder] = await tx
        .insert(orders)
        .values({
          brokerId,
          customerId,
          status: "APPROVED",
          reviewRevision: 4,
          totalAmount: "100.00",
        })
        .returning();
      await tx.execute(sql`select set_config('grainpure.allow_order_replacement', 'on', true)`);
      const [createdItem] = await tx
        .insert(orderItems)
        .values({
          orderId: createdOrder.id,
          productId,
          quantity: "10",
          capturedUnitPrice: "10.00",
          capturedUnit: "KG",
          itemTotal: "100.00",
          dispatchedQuantity: "3",
          pendingQuantity: "7",
        })
        .returning();
      return { order: createdOrder, item: createdItem };
    });
    orderId = order.id;
    orderItemId = item.id;
    const [dispatch] = await db
      .insert(dispatches)
      .values({ orderId, supervisorId, dispatchNumber: `REP-${suffix}` })
      .returning();
    dispatchId = dispatch.id;
    await db.insert(dispatchItems).values({ dispatchId, orderItemId, quantity: "3" });

    const before = new Date();
    const replacement = await replaceApprovedOrder({
      orderId,
      actorId: adminUserId,
      reason: "Corrected customer quantity",
      expectedRevision: 4,
      idempotencyKey: crypto.randomUUID(),
      items: [{ orderItemId, quantity: 12 }],
    });
    const after = new Date();
    expect(replacement).not.toBeNull();
    if (!replacement) throw new Error("Replacement was not recorded");
    replacementId = replacement.id;

    const [updatedOrder] = await db.select().from(orders).where(eq(orders.id, orderId));
    const [updatedItem] = await db.select().from(orderItems).where(eq(orderItems.id, orderItemId));
    const [storedDispatch] = await db
      .select()
      .from(dispatches)
      .where(eq(dispatches.id, dispatchId));
    const [storedDispatchItem] = await db
      .select()
      .from(dispatchItems)
      .where(eq(dispatchItems.dispatchId, dispatchId));
    const [storedReplacement] = await db
      .select()
      .from(replacementRecords)
      .where(eq(replacementRecords.id, replacementId));
    const audits = await db
      .select()
      .from(auditEvents)
      .where(and(eq(auditEvents.entityId, orderId), eq(auditEvents.eventType, "ORDER_REPLACED")));

    expect(updatedOrder.id).toBe(orderId);
    expect(updatedOrder.reviewRevision).toBe(5);
    expect(updatedOrder.totalAmount).toBe("120.00");
    expect(updatedItem.quantity).toBe("12.000");
    expect(updatedItem.dispatchedQuantity).toBe("3.000");
    expect(updatedItem.pendingQuantity).toBe("9.000");
    expect(storedDispatch.id).toBe(dispatchId);
    expect(storedDispatchItem.quantity).toBe("3.000");
    expect(storedReplacement.actorId).toBe(adminUserId);
    expect(storedReplacement.reason).toBe("Corrected customer quantity");
    expect(storedReplacement.createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
    expect(storedReplacement.createdAt.getTime()).toBeLessThanOrEqual(after.getTime());
    expect(JSON.parse(storedReplacement.previousSnapshot)).toEqual([
      expect.objectContaining({ orderItemId, quantity: "10.000", dispatchedQuantity: "3.000" }),
    ]);
    expect(JSON.parse(storedReplacement.replacementSnapshot)).toEqual([
      expect.objectContaining({
        orderItemId,
        quantity: "12",
        dispatchedQuantity: "3.000",
        pendingQuantity: "9",
      }),
    ]);
    expect(audits).toHaveLength(1);
    expect(audits[0].actorId).toBe(adminUserId);
    expect(audits[0].actorRole).toBe("ADMIN");
    expect(JSON.parse(audits[0].details ?? "{}")).toEqual(
      expect.objectContaining({
        reason: "Corrected customer quantity",
        replacementRecordId: replacementId,
      }),
    );
  }, 30_000);
});
