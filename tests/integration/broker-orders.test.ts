import { describe, expect, it } from "vitest";
import { validateCustomerOwnership } from "../../src/features/customers/customer-service";
import { canBrokerMutateOrder } from "../../src/features/orders/order-service";

describe("broker order ownership integration", () => {
  it("denies cross-broker customer and order access", () => {
    expect(validateCustomerOwnership("broker-a", "broker-b")).toBe(false);
  });

  it("allows broker edits only for draft and rejected states", () => {
    expect(canBrokerMutateOrder("DRAFT", "broker-a", "broker-a")).toBe(true);
    expect(canBrokerMutateOrder("REJECTED", "broker-a", "broker-a")).toBe(true);
    expect(canBrokerMutateOrder("APPROVED", "broker-a", "broker-a")).toBe(false);
    expect(canBrokerMutateOrder("PENDING_APPROVAL", "broker-b", "broker-a")).toBe(false);
  });
});
