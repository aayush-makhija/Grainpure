import { describe, expect, it } from "vitest";
import {
  validateCustomerOwnership,
  validateSelfCustomer,
} from "../../src/features/customers/customer-service";

describe("broker customer management", () => {
  it("allows access only to the owning broker", () => {
    expect(validateCustomerOwnership("broker-a", "broker-a")).toBe(true);
    expect(validateCustomerOwnership("broker-a", "broker-b")).toBe(false);
  });

  it("requires a separate active self-customer per broker", () => {
    expect(validateSelfCustomer([], "broker-a")).toBe(true);
    expect(
      validateSelfCustomer(
        [{ brokerId: "broker-a", isSelfCustomer: true, active: true }],
        "broker-a",
      ),
    ).toBe(false);
    expect(
      validateSelfCustomer(
        [{ brokerId: "broker-b", isSelfCustomer: true, active: true }],
        "broker-a",
      ),
    ).toBe(true);
  });
});
