import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  AuthorizationError,
  isLegacyManagedUserRole,
  requireOwner,
  requireRole,
} from "../../src/auth/authorization";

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

  it("limits the legacy account mutation to operational roles", () => {
    expect(isLegacyManagedUserRole("BROKER")).toBe(true);
    expect(isLegacyManagedUserRole("WAREHOUSE_SUPERVISOR")).toBe(true);
    expect(isLegacyManagedUserRole("ADMIN")).toBe(false);
    expect(isLegacyManagedUserRole("SYSTEM_ADMIN")).toBe(false);
  });

  it("keeps System Admin provisioning role-scoped and database-enforced", () => {
    const seed = readFileSync("src/db/seed.ts", "utf8");
    const migration = readFileSync("src/db/migrations/0014_system_admin_singleton.sql", "utf8");

    expect(seed).toContain('role === "SYSTEM_ADMIN"');
    expect(seed).toContain("eq(users.role, role)");
    expect(migration).toContain("CREATE UNIQUE INDEX IF NOT EXISTS users_single_system_admin_idx");
    expect(migration).toContain("WHERE role::text = 'SYSTEM_ADMIN'");
  });
});
