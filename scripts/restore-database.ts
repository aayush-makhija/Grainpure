import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);
const backup = process.argv[2];
if (!backup) throw new Error("Usage: tsx scripts/restore-database.ts <backup-file>");
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
await run("pg_restore", ["--no-owner", "--exit-on-error", "--dbname", process.env.DATABASE_URL, backup]);
console.log("Restore completed; run npm run db:migrate and npm run test:integration to verify schema and history.");
