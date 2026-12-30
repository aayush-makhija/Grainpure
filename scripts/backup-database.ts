import { createDatabaseBackup } from "../src/db/backup";
import { basename } from "node:path";

const outputFile = process.argv[2];
if (!outputFile) throw new Error("Usage: tsx scripts/backup-database.ts <backup-file>");

await createDatabaseBackup(outputFile);
const currentPath = `${outputFile}.current`;
console.log(`Backup completed: ${currentPath}/${basename(outputFile)}`);
console.log(`Recovery baseline completed: ${currentPath}/${basename(outputFile)}.baseline.json`);
