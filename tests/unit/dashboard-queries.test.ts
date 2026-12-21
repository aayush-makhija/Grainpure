import { describe, expect, it } from "vitest";
import { parsePagination, parseSort } from "@/src/lib/pagination";
import { getSearchStatusScope } from "@/src/features/orders/order-queries";

describe("role dashboard query helpers", () => {
  it("clamps page sizes and offsets to safe bounds", () => {
    expect(parsePagination(new URLSearchParams("offset=-4&limit=500"))).toEqual({
      offset: 0,
      limit: 100,
    });
    expect(parsePagination(new URLSearchParams("offset=40&limit=10"))).toEqual({
      offset: 40,
      limit: 10,
    });
  });
  it("accepts only supported sort keys", () => {
    expect(parseSort("status", ["status", "customer"] as const, "customer")).toBe("status");
    expect(parseSort("sql", ["status", "customer"] as const, "customer")).toBe("customer");
  });
  it("keeps broker dashboard search scoped by the broker identity", async () => {
    const source = await import("node:fs/promises").then((fs) =>
      fs.readFile("src/features/orders/order-queries.ts", "utf8"),
    );
    expect(source).toContain('query.role === "BROKER"');
    expect(source).toContain("eq(brokers.userId, query.userId)");
    expect(source).toContain('query.role === "BROKER" ? {} : { brokerName: users.name }');
  });
  it("limits warehouse order search to orders that have been approved regardless of requested status", () => {
    expect(getSearchStatusScope("WAREHOUSE_SUPERVISOR")).toEqual(["APPROVED", "COMPLETED"]);
    expect(getSearchStatusScope("ADMIN")).toBeUndefined();
    expect(getSearchStatusScope("BROKER")).toBeUndefined();
  });
});
