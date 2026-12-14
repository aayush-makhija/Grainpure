import { and, eq, inArray } from "drizzle-orm";
import { db, type DatabaseTransaction } from "@/src/db";
import { products } from "@/src/db/schema";

export type ControlledUnit = "KG" | "QUINTAL" | "TONNE" | "BAG" | "PIECE";

export function validateProductSelection(
  product: { active: boolean; unit: ControlledUnit },
  requestedUnit?: ControlledUnit,
) {
  if (!product.active) return false;
  return !requestedUnit || product.unit === requestedUnit;
}

export async function getActiveProducts(
  productIds?: string[],
  executor: typeof db | DatabaseTransaction = db,
) {
  if (productIds?.length) {
    return executor
      .select()
      .from(products)
      .where(and(eq(products.active, true), inArray(products.id, productIds)));
  }
  return executor.select().from(products).where(eq(products.active, true));
}

export async function getActiveProduct(productId: string) {
  const [product] = await db
    .select()
    .from(products)
    .where(and(eq(products.id, productId), eq(products.active, true)))
    .limit(1);
  return product ?? null;
}
