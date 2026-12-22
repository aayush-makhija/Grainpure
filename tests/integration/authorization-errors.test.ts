import { describe, expect, it } from "vitest";
import { AuthorizationError, requireOwner, requireRole } from "../../src/auth/authorization";

describe("shared authorization boundaries", () => {
  it("rejects missing and inactive identities", () => {
    expect(() => requireRole(null, ["ADMIN"])).toThrow(AuthorizationError);
    expect(() => requireRole({ id: "u1", role: "ADMIN", active: false }, ["ADMIN"])).toThrow(
      "Authentication is required",
    );
  });

  it("rejects disallowed roles and cross-owner reads", () => {
    expect(() => requireRole({ id: "u1", role: "BROKER", active: true }, ["ADMIN"])).toThrow(
      "This action is not permitted",
    );
    expect(() => requireOwner({ id: "u1", role: "BROKER", active: true }, "u2")).toThrow(
      "This record is outside your account scope",
    );
  });

  it("allows an owner and Admin access", () => {
    expect(() => requireOwner({ id: "u1", role: "BROKER", active: true }, "u1")).not.toThrow();
    expect(() => requireOwner({ id: "admin", role: "ADMIN", active: true }, "u1")).not.toThrow();
  });
});
