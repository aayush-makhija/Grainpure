import { describe, expect, it } from "vitest";
import { requireRole, requireOwner, AuthorizationError } from "../../src/auth/authorization";

describe("role and account authorization", () => {
  it("allows only the required role", () => {
    expect(() => requireRole({ id: "u1", role: "ADMIN", active: true }, ["ADMIN"])).not.toThrow();
    expect(() => requireRole({ id: "u2", role: "BROKER", active: true }, ["ADMIN"])).toThrow(
      AuthorizationError,
    );
  });

  it("rejects deactivated accounts", () => {
    expect(() => requireRole({ id: "u1", role: "ADMIN", active: false }, ["ADMIN"])).toThrow(
      "Authentication is required",
    );
  });

  it("enforces Broker ownership", () => {
    expect(() => requireOwner({ id: "u1", role: "BROKER", active: true }, "u1")).not.toThrow();
    expect(() => requireOwner({ id: "u1", role: "BROKER", active: true }, "u2")).toThrow(
      AuthorizationError,
    );
  });
});
