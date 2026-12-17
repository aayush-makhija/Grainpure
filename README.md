# Grainpure

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and set `DATABASE_URL`.
3. Apply database migrations with `npm run db:migrate:local`.
4. Start the app with `npm run dev`.

## Existing deployment migration

Before applying migrations to an existing deployment, pause writes that can
change orders, order items, or dispatch items. Drain older application
instances and their in-flight requests, then run the migration command for the
deployment. Keep writes paused until all migrations complete successfully.

Migration `0002_dapper_green_goblin` validates that stored quantities are whole
numbers before converting them to scale zero. It takes an `ACCESS EXCLUSIVE`
lock on `order_items` and `dispatch_items` before validation and retains both
locks through the conversions, so no writer can commit a fractional value
between the check and conversion. If fractional values exist, the migration
fails and the deployment must correct those records before retrying; do not
rely on the scale conversion to round them.

## Rollback after database cutover

After these migrations succeed, do not resume writes from the merge-base
application against this database. Its older quantity contract can reject
previously valid fractional writes, and it has no Admin review or replacement
workflow for decisions and corrections committed after cutover. Keep all
writers running that application isolated from the migrated database until a
forward application recovery is ready, or a database recovery plan has been
verified to preserve post-cutover orders, Admin decisions, and correction
history. Restoring the older application alone does not restore that data or
make the database compatible with its write contract.
