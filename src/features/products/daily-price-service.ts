import { and, eq } from "drizzle-orm";
import { db, type DatabaseTransaction } from "@/src/db";
import { productDailyPrices } from "@/src/db/schema";
import type { ControlledUnit } from "./product-selection";
export function todayUtc() {
  return new Date(new Date().toISOString().slice(0, 10));
}
export async function setDailyPrice(input: {
  productId: string;
  priceDate: Date;
  unit: ControlledUnit;
  unitPrice: string;
  createdById: string;
}) {
  const [price] = await db
    .insert(productDailyPrices)
    .values(input)
    .onConflictDoUpdate({
      target: [productDailyPrices.productId, productDailyPrices.priceDate, productDailyPrices.unit],
      set: { unitPrice: input.unitPrice, createdById: input.createdById },
    })
    .returning();
  return price;
}
export async function deleteDailyPrice(input: {
  productId: string;
  priceDate: Date;
  unit: ControlledUnit;
}) {
  await db
    .delete(productDailyPrices)
    .where(
      and(
        eq(productDailyPrices.productId, input.productId),
        eq(productDailyPrices.priceDate, input.priceDate),
        eq(productDailyPrices.unit, input.unit),
      ),
    );
}
export async function getTodayPrices() {
  return db.select().from(productDailyPrices).where(eq(productDailyPrices.priceDate, todayUtc()));
}
export async function getPricesForDate(priceDate: Date) {
  return db.select().from(productDailyPrices).where(eq(productDailyPrices.priceDate, priceDate));
}
export async function getDailyPrice(
  productId: string,
  unit: ControlledUnit,
  priceDate = todayUtc(),
  executor: typeof db | DatabaseTransaction = db,
): Promise<{ unitPrice: string; unit: ControlledUnit } | null> {
  const [price] = await executor
    .select()
    .from(productDailyPrices)
    .where(
      and(
        eq(productDailyPrices.productId, productId),
        eq(productDailyPrices.unit, unit),
        eq(productDailyPrices.priceDate, priceDate),
      ),
    )
    .limit(1);
  if (price) return { unit: price.unit as ControlledUnit, unitPrice: price.unitPrice };
  if (unit === "QUINTAL") {
    const kgPrice = await getDailyPrice(productId, "KG", priceDate, executor);
    if (kgPrice)
      return {
        ...kgPrice,
        unit: "QUINTAL" as const,
        unitPrice: (Number(kgPrice.unitPrice) * 100).toFixed(2),
      };
  }
  return null;
}
