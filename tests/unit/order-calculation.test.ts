import { describe, expect, it, vi } from "vitest";
import type { DatabaseTransaction } from "../../src/db";
import { getDailyPrice } from "../../src/features/products/daily-price-service";
import {
  calculateOrderLine,
  calculateOrderTotal,
  normalizeOrderQuantity,
  resolveEditedUnitPrice,
  validateOrderItems,
} from "../../src/features/orders/order-service";

vi.mock("../../src/features/products/daily-price-service", () => ({
  getDailyPrice: vi.fn(),
}));

describe("order calculations", () => {
  it("captures price and quantity into an exact item total", () => {
    expect(calculateOrderLine({ quantity: 2, capturedUnitPrice: 125.5 })).toEqual({
      quantity: 2,
      capturedUnitPrice: 125.5,
      itemTotal: 251,
    });
  });

  it("rejects zero, negative, and mismatched-unit items", () => {
    expect(validateOrderItems([{ quantity: 0, unit: "KG", productUnit: "KG" }])).toBe(false);
    expect(validateOrderItems([{ quantity: -1, unit: "KG", productUnit: "KG" }])).toBe(false);
    expect(validateOrderItems([{ quantity: 1, unit: "KG", productUnit: "TONNE" }])).toBe(false);
  });

  it("calculates the total across multi-product items", () => {
    expect(calculateOrderTotal([313.75, 40, 100])).toBe(453.75);
  });

  it("accepts only positive whole quantities", () => {
    expect(normalizeOrderQuantity(2)).toBe(2);
    expect(() => normalizeOrderQuantity(1.5)).toThrow(
      "Item quantities must be positive whole numbers",
    );
    expect(() => normalizeOrderQuantity(0)).toThrow(
      "Item quantities must be positive whole numbers",
    );
  });

  it("retains the captured price when the unit is unchanged", async () => {
    const transaction = {} as DatabaseTransaction;
    await expect(
      resolveEditedUnitPrice({
        productId: "product-a",
        existingCapturedUnit: "KG",
        selectedUnit: "KG",
        existingCapturedUnitPrice: "125.50",
        transaction,
      }),
    ).resolves.toBe(125.5);
    expect(getDailyPrice).not.toHaveBeenCalled();
  });

  it("resolves new or changed units from the daily price service", async () => {
    const transaction = {} as DatabaseTransaction;
    vi.mocked(getDailyPrice).mockResolvedValue({ unit: "QUINTAL", unitPrice: "150.00" });

    await expect(
      resolveEditedUnitPrice({
        productId: "product-a",
        existingCapturedUnit: "KG",
        selectedUnit: "QUINTAL",
        existingCapturedUnitPrice: "125.50",
        transaction,
      }),
    ).resolves.toBe(150);
    expect(getDailyPrice).toHaveBeenCalledWith("product-a", "QUINTAL", undefined, transaction);
  });
});
