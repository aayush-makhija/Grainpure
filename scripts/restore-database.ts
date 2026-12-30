import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);
const backup = process.argv[2];
if (!backup) throw new Error("Usage: tsx scripts/restore-database.ts <backup-file>");
if (!process.env.RECOVERY_DATABASE_URL) throw new Error("RECOVERY_DATABASE_URL is required");
try {
  await run("pg_restore", [
    "--no-owner",
    "--exit-on-error",
    "--dbname",
    process.env.RECOVERY_DATABASE_URL,
    backup,
  ]);
  console.log(
    "Restore completed; run migrations against RECOVERY_DATABASE_URL, then npm run db:recovery-check.",
  );
} catch {
  console.error("Database restore failed");
  process.exitCode = 1;
}
