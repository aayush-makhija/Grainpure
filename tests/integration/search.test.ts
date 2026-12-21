import { describe, expect, it } from "vitest";
import { buildPageHref, parsePagination, parseSort } from "@/src/lib/pagination";

describe("search filters and pagination", () => {
  it("preserves filters while moving between result pages", () => {
    const filters = new URLSearchParams("search=rice&status=APPROVED&limit=20");
    expect(buildPageHref("/api/orders/search", filters, 40)).toBe(
      "/api/orders/search?search=rice&status=APPROVED&limit=20&offset=40",
    );
  });
  it("limits invalid or excessive pagination and sort inputs", () => {
    expect(parsePagination(new URLSearchParams("offset=abc&limit=0"))).toEqual({
      offset: 0,
      limit: 20,
    });
    expect(parsePagination(new URLSearchParams("offset=10&limit=1000"), 25, 50)).toEqual({
      offset: 10,
      limit: 50,
    });
    expect(parseSort("unknown", ["createdAt", "customer"] as const, "createdAt")).toBe("createdAt");
  });
  it("does not include dispatch projections in the broker dashboard source", async () => {
    const fs = await import("node:fs/promises");
    const source = await fs.readFile("src/features/dashboards/broker-dashboard.ts", "utf8");
    expect(source).not.toContain("dispatch");
    expect(source).toContain("getBrokerDashboard");
  });
});
