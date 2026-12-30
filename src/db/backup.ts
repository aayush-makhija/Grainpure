import { execFile } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { promisify } from "node:util";
import { neonConfig, Pool } from "@neondatabase/serverless";
import ws from "ws";

neonConfig.webSocketConstructor = ws;

const execFileAsync = promisify(execFile);

const fillerProductNames = [
  "Premium Rice",
  "Chana Dal - Vishal",
  "Chana Dal - Katta",
  "Chana Dal - Regular",
];
const fillerProductRemovalMigrationTimestamp = 1797952000000;

export async function createDatabaseBackup(outputFile: string) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");
  const pool = new Pool({ connectionString: url });
  const client = await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const snapshotResult = await client.query<{ snapshot: string }>(
      "SELECT pg_export_snapshot() AS snapshot",
    );
    const snapshot = snapshotResult.rows[0].snapshot;

    await execFileAsync("pg_dump", [
      "--format=custom",
      "--no-owner",
      "--snapshot",
      snapshot,
      "--file",
      outputFile,
      url,
    ]);

    const result = await client.query<{
      products: string;
      removableFillerProducts: string;
      orders: string;
      statusHistory: string;
      dispatches: string;
      replacements: string;
      audits: string;
      migration0011Applied: boolean;
    }>(
      `SELECT
        (SELECT count(*)::text FROM products) AS products,
        (SELECT count(*)::text FROM products p WHERE p.name = ANY($1)
          AND NOT EXISTS (SELECT 1 FROM order_items i WHERE i.product_id = p.id)) AS "removableFillerProducts",
        (SELECT count(*)::text FROM orders) AS orders,
        (SELECT count(*)::text FROM order_status_history) AS "statusHistory",
        (SELECT count(*)::text FROM dispatches) AS dispatches,
        (SELECT count(*)::text FROM replacement_records) AS replacements,
        (SELECT count(*)::text FROM audit_events) AS audits,
        EXISTS (
          SELECT 1 FROM "drizzle"."__drizzle_migrations"
          WHERE created_at >= $2
        ) AS "migration0011Applied"`,
      [fillerProductNames, fillerProductRemovalMigrationTimestamp],
    );
    const counts = result.rows[0];
    await writeFile(
      `${outputFile}.baseline.json`,
      `${JSON.stringify(
        {
          version: 1,
          policy: "exact counts after declared migration adjustments",
          counts: {
            products: Number(counts.products),
            orders: Number(counts.orders),
            statusHistory: Number(counts.statusHistory),
            dispatches: Number(counts.dispatches),
            replacements: Number(counts.replacements),
            audits: Number(counts.audits),
          },
          migrationAdjustments: {
            products: counts.migration0011Applied ? 0 : -Number(counts.removableFillerProducts),
          },
        },
        null,
        2,
      )}\n`,
      "utf8",
    );
    await client.query("COMMIT");
  } catch {
    await client.query("ROLLBACK").catch(() => undefined);
    throw new Error("Database backup or recovery baseline failed");
  } finally {
    client.release();
    await pool.end();
  }
  return outputFile;
}
