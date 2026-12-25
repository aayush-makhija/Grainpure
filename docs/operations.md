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

Run `npm run db:backup -- backups/grainpure.dump` on the scheduled backup host. Store encrypted dumps for 35 days, with weekly copies retained for 12 weeks. Backups must not be committed to source control.

Restore into an isolated database with `npm run db:restore -- backups/grainpure.dump`, then run `npm run db:migrate` and `npm run test:integration`. The recovery check must confirm migrated schema, foreign-key integrity, order status history, dispatch history, replacement snapshots, and audit events before promotion.

