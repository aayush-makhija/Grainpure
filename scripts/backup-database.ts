import { createDatabaseBackup } from "../src/db/backup";

const outputFile = process.argv[2];
if (!outputFile) throw new Error("Usage: tsx scripts/backup-database.ts <backup-file>");

await createDatabaseBackup(outputFile);
console.log(`Backup completed: ${outputFile}`);
console.log(`Recovery baseline completed: ${outputFile}.baseline.json`);
