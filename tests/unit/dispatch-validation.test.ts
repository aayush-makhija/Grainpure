import { describe, expect, it } from "vitest";
import { validateDispatchItems } from "@/src/features/dispatches/dispatch-validation";

const item = {
  orderItemId: "item-1",
  quantity: 5,
  unit: "KG",
  capturedUnit: "KG",
  pendingQuantity: "10.000",
};

describe("warehouse dispatch validation", () => {
  it("accepts positive whole quantities within the pending balance", () => {
    expect(validateDispatchItems([item])).toBe(true);
  });

  it("rejects zero and negative quantities", () => {
    expect(() => validateDispatchItems([{ ...item, quantity: 0 }])).toThrow(
      "DISPATCH_QUANTITY_INVALID",
    );
    expect(() => validateDispatchItems([{ ...item, quantity: -1 }])).toThrow(
      "DISPATCH_QUANTITY_INVALID",
    );
  });

  it("requires at least one dispatch item", () => {
    expect(() => validateDispatchItems([])).toThrow("DISPATCH_ITEMS_REQUIRED");
  });

  it("rejects fractional quantities", () => {
    expect(() => validateDispatchItems([{ ...item, quantity: 1.5 }])).toThrow(
      "DISPATCH_QUANTITY_INVALID",
    );
  });

  it("rejects mismatched controlled units", () => {
    expect(() => validateDispatchItems([{ ...item, unit: "TONNE" }])).toThrow(
      "DISPATCH_UNIT_MISMATCH",
    );
  });

  it("rejects overbalance, duplicate, and mismatched items", () => {
    expect(() => validateDispatchItems([{ ...item, quantity: 11 }])).toThrow(
      "DISPATCH_OVER_BALANCE",
    );
    expect(() => validateDispatchItems([item, item])).toThrow("DUPLICATE_DISPATCH_ITEM");
  });

  it("rejects malformed or negative pending balances", () => {
    expect(() => validateDispatchItems([{ ...item, pendingQuantity: "not-a-number" }])).toThrow(
      "DISPATCH_BALANCE_INVALID",
    );
    expect(() => validateDispatchItems([{ ...item, pendingQuantity: "-1" }])).toThrow(
      "DISPATCH_BALANCE_INVALID",
    );
  });
});
