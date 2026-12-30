import { describe, expect, it } from "vitest";
import {
  calculateOrderLine,
  calculateOrderTotal,
  normalizeOrderQuantity,
  resolveEditedUnitPrice,
  validateOrderItems,
} from "../../src/features/orders/order-service";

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

  it("retains captured price for unchanged units and uses legacy price for new or changed units", () => {
    expect(
      resolveEditedUnitPrice({
        existingCapturedUnit: "KG",
        selectedUnit: "KG",
        existingCapturedUnitPrice: "125.50",
        legacyUnitPrice: 999,
      }),
    ).toBe(125.5);
    expect(resolveEditedUnitPrice({ selectedUnit: "KG", legacyUnitPrice: 99.25 })).toBe(99.25);
    expect(
      resolveEditedUnitPrice({
        existingCapturedUnit: "KG",
        selectedUnit: "QUINTAL",
        existingCapturedUnitPrice: "125.50",
        legacyUnitPrice: 150,
      }),
    ).toBe(150);
  });
});
