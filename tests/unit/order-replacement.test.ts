import { describe, expect, it } from "vitest";
import { validateReplacementItems } from "@/src/features/orders/replacement-service";
describe("approved-order replacement invariants", () => {
  it("preserves dispatched quantities by rejecting reductions below dispatch", () => {
    expect(() => validateReplacementItems([{ id: "item-1", quantity: "10", dispatchedQuantity: "6" }], [{ orderItemId: "item-1", quantity: 5 }])).toThrow("REPLACEMENT_QUANTITY_BELOW_DISPATCHED");
  });
  it("requires every original item in the replacement snapshot", () => {
    expect(() => validateReplacementItems([{ id: "item-1", quantity: "10", dispatchedQuantity: "0" }, { id: "item-2", quantity: "4", dispatchedQuantity: "0" }], [{ orderItemId: "item-1", quantity: 10 }])).toThrow("REPLACEMENT_ITEMS_INVALID");
  });
});
