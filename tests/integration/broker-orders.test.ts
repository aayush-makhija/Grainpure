import { describe, expect, it } from "vitest";
import { validateCustomerOwnership } from "../../src/features/customers/customer-service";
import {
  canBrokerMutateOrder,
  validateUniqueOrderItems,
} from "../../src/features/orders/order-service";

describe("broker order ownership integration", () => {
  it("denies cross-broker customer and order access", () => {
    expect(validateCustomerOwnership("broker-a", "broker-b")).toBe(false);
  });

  it("allows broker edits only in permitted statuses and for the owning broker", () => {
    expect(canBrokerMutateOrder("DRAFT", "broker-a", "broker-a")).toBe(true);
    expect(canBrokerMutateOrder("REJECTED", "broker-a", "broker-a")).toBe(true);
    expect(canBrokerMutateOrder("PENDING_APPROVAL", "broker-a", "broker-a")).toBe(true);
    expect(canBrokerMutateOrder("APPROVED", "broker-a", "broker-a")).toBe(false);
    expect(canBrokerMutateOrder("COMPLETED", "broker-a", "broker-a")).toBe(false);
    expect(canBrokerMutateOrder("PENDING_APPROVAL", "broker-b", "broker-a")).toBe(false);
  });

  it("allows one line per product and rejects duplicate product lines", () => {
    expect(
      validateUniqueOrderItems([
        { productId: "product-a", quantity: 1 },
        { productId: "product-b", quantity: 2 },
      ]),
    ).toBe(true);
    expect(
      validateUniqueOrderItems([
        { productId: "product-a", quantity: 1 },
        { productId: "product-a", quantity: 2 },
      ]),
    ).toBe(false);
  });
});
