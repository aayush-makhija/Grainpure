import { describe, expect, it } from "vitest";
import {
  calculateOrderLine,
  calculateOrderTotal,
  validateOrderItems,
} from "../../src/features/orders/order-service";

describe("order calculations", () => {
  it("captures price and quantity into an exact item total", () => {
    expect(calculateOrderLine({ quantity: 2.5, capturedUnitPrice: 125.5 })).toEqual({
      quantity: 2.5,
      capturedUnitPrice: 125.5,
      itemTotal: 313.75,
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
});
