# Operations and recovery

## Database backups

Use the managed PostgreSQL provider's automated backups and point-in-time recovery
for the production database. Keep backups in the provider's protected backup
storage, restrict restore access to database operators, and retain backups for at
least 30 days (or longer where the organization's retention policy requires it).
Record the latest successful backup and periodically validate a restore into an
isolated database. Never restore over production as a first validation step.

## Applying migrations

1. Take and verify a recent recoverable backup.
2. Pause order, review, dispatch, reversal, and account writes; drain in-flight
   requests and older application instances.
3. Apply the pending migrations with `npm run db:migrate:local` (or `npm run
db:migrate` in the configured deployment environment).
4. Check migration completion and application health before resuming writes.

Migrations are forward-only when they protect append-only operational records.
If one fails, keep writes paused, inspect the database and migration error, and
prepare a corrective forward migration. Do not delete or rewrite order,
dispatch, reversal, audit, or replacement history to force a rollback.

## Recovery

For an application release failure, roll back the application only when the
previous release remains compatible with the migrated schema and data contract.
Otherwise keep traffic paused and prepare a compatible forward release. For a
database restore, restore to an isolated database first, verify orders and all
operational history, then plan cutover so writes committed after the recovery
point are accounted for. Restoring the database can discard newer transactions;
reconcile them before reopening writes.

After recovery, verify login and role boundaries, order status and item totals,
dispatch pending balances, latest audit events, and the ability to create one
controlled test transaction.

# Backup and recovery

Run `npm run db:backup -- backups/grainpure.dump` on the scheduled backup host. This invokes the dedicated ESM backup entry point. Each run is staged in a unique directory under `backups/grainpure.dump.runs/`; after both files succeed, `backups/grainpure.dump.current/` is atomically updated to the completed run. Store encrypted dumps for 35 days, with weekly copies retained for 12 weeks. Backups must not be committed to source control.

Restore into an isolated database, never the application target:

```bash
set -euo pipefail
export RECOVERY_DATABASE_URL='postgresql://...isolated-restore-target...'
export BACKUP_CURRENT='backups/grainpure.dump.current'
export RECOVERY_BASELINE_FILE="$BACKUP_CURRENT/grainpure.dump.baseline.json"
npm run db:restore -- "$BACKUP_CURRENT/grainpure.dump"
DATABASE_URL="$RECOVERY_DATABASE_URL" npm run db:migrate
npm run db:recovery-check
```

`db:backup` publishes a current run directory containing the dump and its
`<dump-file>.baseline.json` sidecar with row counts from the backup point. The
recovery policy is exact counts for protected
operational tables, with only explicitly recorded migration adjustments allowed;
the known filler-product retirement is recorded automatically. `db:recovery-check`
fails when the adjusted baseline does not match the restored data. The
`set -euo pipefail` guard is required: a failed `db:restore` must stop the
sequence before migrations or verification run. Do not promote or reopen writes
until this gate exits successfully. The fixture-based integration suites are
supplementary and do not replace this restore-target check.
