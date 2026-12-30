import { readFile } from "node:fs/promises";
import type { QueryResult } from "@neondatabase/serverless";
import { sql } from "drizzle-orm";

const recoveryUrl = process.env.RECOVERY_DATABASE_URL?.trim();
const baselineFile = process.env.RECOVERY_BASELINE_FILE?.trim();
if (!recoveryUrl) {
  throw new Error("RECOVERY_DATABASE_URL is required and must point to an isolated restore target");
}
if (!baselineFile) throw new Error("RECOVERY_BASELINE_FILE is required");

type Metric = "products" | "orders" | "statusHistory" | "dispatches" | "replacements" | "audits";
type RecoveryBaseline = {
  version: number;
  policy: string;
  counts: Record<Metric, number>;
  migrationAdjustments?: Partial<Record<Metric, number>>;
};
let baseline: RecoveryBaseline;
try {
  baseline = JSON.parse(await readFile(baselineFile, "utf8")) as RecoveryBaseline;
} catch {
  throw new Error(`Recovery baseline could not be read: ${baselineFile}`);
}
if (baseline.version !== 1 || !baseline.policy || !baseline.counts) {
  throw new Error("Recovery baseline is invalid");
}

// Set the target before loading the database proxy so this check cannot
// accidentally inspect the application or production connection.
process.env.DATABASE_URL = recoveryUrl;
const { db } = await import("../src/db/index");

type Row = Record<string, string | number | bigint>;
const rows = <T extends Row>(result: QueryResult<T>): T[] => result.rows;
const requiredTables = [
  "users",
  "orders",
  "order_items",
  "order_status_history",
  "dispatches",
  "dispatch_items",
  "replacement_records",
  "audit_events",
];

const tableResult = rows<{ table_name: string }>(
  await db.execute(
    sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`,
  ),
);
const availableTables = new Set(tableResult.map((row) => row.table_name));
const missingTables = requiredTables.filter((table) => !availableTables.has(table));
if (missingTables.length > 0) {
  throw new Error(`Recovery schema is incomplete; missing tables: ${missingTables.join(", ")}`);
}

const roleResult = rows<{ enumlabel: string }>(
  await db.execute(sql`SELECT enumlabel FROM pg_enum WHERE enumtypid = 'role'::regtype`),
);
if (!roleResult.some((row) => row.enumlabel === "SYSTEM_ADMIN")) {
  throw new Error("Recovery schema is missing the SYSTEM_ADMIN role migration");
}

const invalidConstraints = rows<{ count: string }>(
  await db.execute(
    sql`SELECT count(*)::text AS count FROM pg_constraint WHERE contype = 'f' AND NOT convalidated`,
  ),
)[0]?.count;
if (Number(invalidConstraints) !== 0) {
  throw new Error(
    `Recovery database has ${invalidConstraints} unvalidated foreign-key constraints`,
  );
}

const checks = [
  [
    "order status history",
    sql`SELECT count(*)::text AS count FROM order_status_history h LEFT JOIN orders o ON o.id = h.order_id WHERE o.id IS NULL`,
  ],
  [
    "dispatch history",
    sql`SELECT count(*)::text AS count FROM dispatch_items i LEFT JOIN dispatches d ON d.id = i.dispatch_id WHERE d.id IS NULL`,
  ],
  [
    "replacement snapshots",
    sql`SELECT count(*)::text AS count FROM replacement_records r LEFT JOIN orders o ON o.id = r.order_id WHERE o.id IS NULL OR r.previous_snapshot IS NULL OR r.replacement_snapshot IS NULL`,
  ],
  [
    "order audit events",
    sql`SELECT count(*)::text AS count FROM audit_events a LEFT JOIN orders o ON o.id = a.entity_id WHERE a.entity_type = 'ORDER' AND o.id IS NULL`,
  ],
] as const;

for (const [name, query] of checks) {
  const count = rows<{ count: string }>(await db.execute(query))[0]?.count ?? "0";
  if (Number(count) !== 0)
    throw new Error(`Recovery check failed for ${name}: ${count} invalid rows`);
}

const totals = rows<{
  orders: string;
  products: string;
  status_history: string;
  dispatches: string;
  replacements: string;
  audits: string;
}>(
  await db.execute(sql`SELECT
    (SELECT count(*) FROM products)::text AS products,
    (SELECT count(*) FROM orders)::text AS orders,
    (SELECT count(*) FROM order_status_history)::text AS status_history,
    (SELECT count(*) FROM dispatches)::text AS dispatches,
    (SELECT count(*) FROM replacement_records)::text AS replacements,
    (SELECT count(*) FROM audit_events)::text AS audits`),
)[0];

const actualCounts: Record<Metric, number> = {
  products: Number(totals.products),
  orders: Number(totals.orders),
  statusHistory: Number(totals.status_history),
  dispatches: Number(totals.dispatches),
  replacements: Number(totals.replacements),
  audits: Number(totals.audits),
};
for (const metric of Object.keys(actualCounts) as Metric[]) {
  const expected = baseline.counts[metric] + (baseline.migrationAdjustments?.[metric] ?? 0);
  if (actualCounts[metric] !== expected) {
    throw new Error(
      `Recovery baseline mismatch for ${metric}: expected ${expected}, found ${actualCounts[metric]} (${baseline.policy})`,
    );
  }
}

console.log("Recovery database verified:", totals);
