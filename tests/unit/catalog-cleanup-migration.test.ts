import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("catalog cleanup migration", () => {
  it("does not delete orders or their operational history", () => {
    const migration = readFileSync(
      "src/db/migrations/0012_delete_filler_product_history.sql",
      "utf8",
    ).toLowerCase();

    expect(migration).not.toMatch(
      /delete\s+from\s+(products|orders|order_items|dispatches|dispatch_items)/,
    );
    expect(migration).not.toMatch(
      /delete\s+from\s+(reversal_references|replacement_records|order_status_history|audit_events)/,
    );
    expect(migration).toContain("intentionally non-destructive");
  });
});
