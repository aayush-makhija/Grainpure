# Quickstart Validation: Grainpure Order Portal

## Prerequisites

- Node.js 20 or newer
- npm or pnpm
- A Neon PostgreSQL database and connection string
- Environment variables for database and Auth.js secret
- The repository logo at `logo.jpg`

## Setup

```bash
npm install
cp .env.example .env.local
npm run db:migrate
```

Before seeding, set `SEED_ADMIN_PASSWORD`, `SEED_BROKER_PASSWORD`, and `SEED_SUPERVISOR_PASSWORD` in `.env.local`. Use strong, unique passwords of at least 12 characters. The seed command stops before inserting users if any required seed password is missing.
Existing accounts are left unchanged by default. To explicitly reset seeded account credentials and reactivate deactivated accounts, run `SEED_RESET_ACCOUNTS=true npm run db:seed`.

```bash
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

## Validation scenarios

### 1. Invite and activate users

1. Sign in as Admin.
2. Invite a Broker and Warehouse Supervisor.
3. Open each one-time activation link before 7 days pass and set a password.
4. Confirm role-specific dashboards are shown.
5. Deactivate a user and confirm login and protected-route access are denied.

### 2. Broker order flow

1. Sign in as Broker.
2. Create a customer and a separate self-customer record.
3. Create an order with at least two active products.
4. Verify one order item per product and captured total.
5. Edit quantity before approval and verify history changes.
6. Submit and verify a unique order number and `PENDING_APPROVAL` status.

### 3. Admin approval

1. Sign in as Admin.
2. Approve one submitted order.
3. Reject another submitted order with a reason.
4. Verify approved items cannot be ordinarily edited by Broker workflows and rejected items return to editable state.

### 4. Warehouse partial dispatch

1. Sign in as Warehouse Supervisor.
2. Open an approved order.
3. Dispatch part of a product, then dispatch the remaining quantity.
4. Verify separate dispatch records, dispatched and pending quantities, and final `COMPLETED` status.
5. Attempt zero, negative, mismatched-unit, and over-dispatched quantities and verify clear rejection.

### 5. Concurrency and correction

1. Submit two dispatch requests concurrently for the last remaining quantity.
2. Confirm only one valid reservation succeeds.
3. Initiate an authorized reversal.
4. Confirm original dispatch remains, the reversal is stored, and pending quantity is recalculated atomically.

### 6. Permissions and history

1. Search and filter as Admin, Broker, and Warehouse Supervisor.
2. Confirm Brokers cannot see another Broker's records or dispatch history.
3. Confirm Warehouse users cannot access Admin-only account actions.
4. Confirm status, approval, rejection, cancellation, dispatch, and reversal history remains readable.

### 7. Responsive and accessibility checks

1. Run the primary journeys at mobile, tablet, and desktop sizes.
2. Verify keyboard navigation and visible focus.
3. Verify loading, empty, success, warning, and failure states.
4. Verify `logo.jpg` appears wherever visible company branding is required.

## Automated checks

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:integration
npm run test:e2e
```

A change is complete only when all checks pass and database integration tests confirm atomic dispatch and authorization behavior.
