import { describe, expect, it } from "vitest";
import { validateReplacementItems } from "@/src/features/orders/replacement-service";
import { isOrderFullyDispatched } from "@/src/features/dispatches/dispatch-balances";

describe("approved order replacement whole quantities", () => {
  const original = [{ id: "item-1", quantity: "2.000", dispatchedQuantity: "0.000" }];

  it("accepts whole quantities", () => {
    expect(() =>
      validateReplacementItems(original, [{ orderItemId: "item-1", quantity: 1 }]),
    ).not.toThrow();
  });

  it("rejects fractional quantities", () => {
    expect(() =>
      validateReplacementItems(original, [{ orderItemId: "item-1", quantity: 1.001 }]),
    ).toThrow("REPLACEMENT_QUANTITY_MUST_BE_WHOLE_POSITIVE");
  });

  it("considers a corrected order complete only when all item balances are zero", () => {
    expect(isOrderFullyDispatched(["0", "0.000"])).toBe(true);
    expect(isOrderFullyDispatched(["0", "1.000"])).toBe(false);
    expect(isOrderFullyDispatched([])).toBe(false);
  });
});
