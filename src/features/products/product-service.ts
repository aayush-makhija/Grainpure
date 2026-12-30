import { desc, eq } from "drizzle-orm";
import { db } from "@/src/db";
import { products } from "@/src/db/schema";
import type { ControlledUnit } from "./product-selection";

export async function listAdminProducts() { return db.select().from(products).orderBy(desc(products.createdAt)); }
export async function createAdminProduct(input: { name: string; description?: string; unitPrice: string; unit: ControlledUnit }) {
  const [product] = await db.insert(products).values(input).returning(); return product;
}
export async function updateAdminProduct(id: string, input: Partial<{ name: string; description: string; unitPrice: string; unit: ControlledUnit }>) {
  const [product] = await db.update(products).set({ ...input, updatedAt: new Date() }).where(eq(products.id, id)).returning(); return product ?? null;
}
export async function setAdminProductActive(id: string, active: boolean) {
  const [product] = await db.update(products).set({ active, deactivatedAt: active ? null : new Date(), updatedAt: new Date() }).where(eq(products.id, id)).returning(); return product ?? null;
}
