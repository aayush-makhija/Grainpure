import { and, eq, desc } from "drizzle-orm";
import { db } from "@/src/db";
import { brokers, customers } from "@/src/db/schema";

export function validateCustomerOwnership(ownerBrokerId: string, actingBrokerId: string) {
  return ownerBrokerId === actingBrokerId;
}

export function validateSelfCustomer(
  records: Array<{ brokerId: string; isSelfCustomer: boolean; active: boolean }>,
  brokerId: string,
) {
  return !records.some(
    (record) => record.brokerId === brokerId && record.isSelfCustomer && record.active,
  );
}

export async function getBrokerIdForUser(userId: string) {
  const [broker] = await db
    .select({ id: brokers.id })
    .from(brokers)
    .where(and(eq(brokers.userId, userId), eq(brokers.active, true)))
    .limit(1);
  return broker?.id ?? null;
}

export async function listBrokerCustomers(brokerId: string) {
  return db
    .select()
    .from(customers)
    .where(and(eq(customers.brokerId, brokerId), eq(customers.active, true)))
    .orderBy(desc(customers.createdAt));
}

export async function listBrokerCustomersForUser(userId: string) {
  return db
    .select({
      id: customers.id,
      brokerId: customers.brokerId,
      name: customers.name,
      email: customers.email,
      phone: customers.phone,
      billingAddress: customers.billingAddress,
      deliveryAddress: customers.deliveryAddress,
      isSelfCustomer: customers.isSelfCustomer,
      active: customers.active,
      createdAt: customers.createdAt,
      updatedAt: customers.updatedAt,
      deactivatedAt: customers.deactivatedAt,
    })
    .from(customers)
    .innerJoin(brokers, eq(customers.brokerId, brokers.id))
    .where(and(eq(brokers.userId, userId), eq(brokers.active, true), eq(customers.active, true)))
    .orderBy(desc(customers.createdAt));
}

export async function getActiveBrokerIdForCustomer(customerId: string, userId: string) {
  const [record] = await db
    .select({ brokerId: brokers.id })
    .from(customers)
    .innerJoin(brokers, eq(customers.brokerId, brokers.id))
    .where(
      and(
        eq(customers.id, customerId),
        eq(customers.active, true),
        eq(brokers.userId, userId),
        eq(brokers.active, true),
      ),
    )
    .limit(1);
  return record?.brokerId ?? null;
}

export async function createBrokerCustomer(
  brokerId: string,
  input: {
    name: string;
    email?: string;
    phone?: string;
    billingAddress?: string;
    deliveryAddress?: string;
    isSelfCustomer?: boolean;
  },
) {
  if (input.isSelfCustomer) {
    const [existing] = await db
      .select({ id: customers.id })
      .from(customers)
      .where(
        and(
          eq(customers.brokerId, brokerId),
          eq(customers.isSelfCustomer, true),
          eq(customers.active, true),
        ),
      )
      .limit(1);
    if (existing) throw new Error("A separate active self-customer already exists");
  }
  const [customer] = await db
    .insert(customers)
    .values({ brokerId, ...input })
    .returning();
  return customer;
}

export async function getOwnedCustomer(customerId: string, brokerId: string) {
  const [customer] = await db
    .select()
    .from(customers)
    .where(and(eq(customers.id, customerId), eq(customers.brokerId, brokerId)))
    .limit(1);
  return customer ?? null;
}

export async function updateOwnedCustomer(
  customerId: string,
  brokerId: string,
  input: Partial<{
    name: string;
    email: string;
    phone: string;
    billingAddress: string;
    deliveryAddress: string;
  }>,
) {
  const owned = await getOwnedCustomer(customerId, brokerId);
  if (!owned) return null;
  const [updated] = await db
    .update(customers)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(customers.id, customerId))
    .returning();
  return updated;
}

export async function deactivateOwnedCustomer(customerId: string, brokerId: string) {
  const owned = await getOwnedCustomer(customerId, brokerId);
  if (!owned) return null;
  const [updated] = await db
    .update(customers)
    .set({ active: false, updatedAt: new Date(), deactivatedAt: new Date() })
    .where(eq(customers.id, customerId))
    .returning();
  return updated;
}
