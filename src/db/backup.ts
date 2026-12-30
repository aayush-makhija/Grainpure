import { execFile } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { promisify } from "node:util";
import { Pool } from "@neondatabase/serverless";

const execFileAsync = promisify(execFile);

const fillerProductNames = [
  "Premium Rice",
  "Chana Dal - Vishal",
  "Chana Dal - Katta",
  "Chana Dal - Regular",
];

export async function createDatabaseBackup(outputFile: string) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");
  try {
    await execFileAsync("pg_dump", ["--format=custom", "--no-owner", "--file", outputFile, url]);
    const pool = new Pool({ connectionString: url });
    try {
      const result = await pool.query<{
        products: string;
        removableFillerProducts: string;
        orders: string;
        statusHistory: string;
        dispatches: string;
        replacements: string;
        audits: string;
      }>(
        `SELECT
          (SELECT count(*)::text FROM products) AS products,
          (SELECT count(*)::text FROM products p WHERE p.name = ANY($1)
            AND NOT EXISTS (SELECT 1 FROM order_items i WHERE i.product_id = p.id)) AS "removableFillerProducts",
          (SELECT count(*)::text FROM orders) AS orders,
          (SELECT count(*)::text FROM order_status_history) AS "statusHistory",
          (SELECT count(*)::text FROM dispatches) AS dispatches,
          (SELECT count(*)::text FROM replacement_records) AS replacements,
          (SELECT count(*)::text FROM audit_events) AS audits`,
        [fillerProductNames],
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
              products: -Number(counts.removableFillerProducts),
            },
          },
          null,
          2,
        )}\n`,
        "utf8",
      );
    } finally {
      await pool.end();
    }
  } catch {
    throw new Error("Database backup or recovery baseline failed");
  }
  return outputFile;
}
