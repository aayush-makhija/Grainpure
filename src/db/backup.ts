import { execFile } from "node:child_process";
import { promisify } from "node:util";
const execFileAsync = promisify(execFile);
export async function createDatabaseBackup(outputFile: string) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");
  try {
    await execFileAsync("pg_dump", ["--format=custom", "--no-owner", "--file", outputFile, url]);
  } catch {
    throw new Error("Database backup failed");
  }
  return outputFile;
}
