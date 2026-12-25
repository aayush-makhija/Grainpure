import { and, desc, eq } from "drizzle-orm";
import { db } from "@/src/db";
import { customers } from "@/src/db/schema";

export async function listAdminCustomers() {
  return db.select().from(customers).orderBy(desc(customers.createdAt));
}

export async function createAdminCustomer(input: { brokerId: string; name: string; email?: string; phone?: string; billingAddress?: string; deliveryAddress?: string; isSelfCustomer?: boolean }) {
  const [customer] = await db.insert(customers).values(input).returning();
  return customer;
}

export async function updateAdminCustomer(id: string, input: Partial<{ name: string; email: string; phone: string; billingAddress: string; deliveryAddress: string }>) {
  const [customer] = await db.update(customers).set({ ...input, updatedAt: new Date() }).where(eq(customers.id, id)).returning();
  return customer ?? null;
}

export async function setAdminCustomerActive(id: string, active: boolean) {
  const [customer] = await db.update(customers).set({ active, deactivatedAt: active ? null : new Date(), updatedAt: new Date() }).where(eq(customers.id, id)).returning();
  return customer ?? null;
}
