import { describe, expect, it } from "vitest";
import { requireRole } from "@/src/auth/authorization";
import { canTransitionOrder } from "@/src/features/orders/order-transitions";

describe("Admin order review boundaries", () => {
  it("permits Admin review and rejects other roles", () => {
    expect(() =>
      requireRole({ id: "admin", role: "ADMIN", active: true }, ["ADMIN"]),
    ).not.toThrow();
    expect(() => requireRole({ id: "broker", role: "BROKER", active: true }, ["ADMIN"])).toThrow();
    expect(() =>
      requireRole({ id: "inactive", role: "ADMIN", active: false }, ["ADMIN"]),
    ).toThrow();
  });

  it("allows decisions only while an order is pending approval", () => {
    expect(canTransitionOrder("PENDING_APPROVAL", "APPROVED")).toBe(true);
    expect(canTransitionOrder("PENDING_APPROVAL", "REJECTED")).toBe(true);
    expect(canTransitionOrder("APPROVED", "APPROVED")).toBe(false);
    expect(canTransitionOrder("REJECTED", "APPROVED")).toBe(false);
  });
});
