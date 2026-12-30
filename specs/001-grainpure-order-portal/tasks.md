---
description: 'Executable task list for the Grainpure Order Portal'
---

# Tasks: Grainpure Order Portal

**Input**: Design documents from `/specs/001-grainpure-order-portal/`

**Prerequisites**: `plan.md`, `spec.md`, `data-model.md`, `research.md`, `contracts/`, `quickstart.md`

**Tests**: Test-first delivery is required by the project constitution. Critical authorization, order, dispatch, and concurrency behavior is covered with unit, integration, and end-to-end tests.

**Organization**: Tasks are grouped by user story so that each story can be implemented and verified independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files and no dependency on incomplete tasks).
- **[Story]**: The user story served by this task (US1-US5).
- Every task includes an exact file path.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize the Next.js application and shared tooling.

- [X] T001 Create the Next.js App Router project structure from `plan.md` in `app/`, `src/`, `tests/`, and `public/`.
- [X] T002 Initialize TypeScript, Next.js 20-compatible dependencies, React 19-compatible dependencies, and Auth.js in `package.json`.
- [X] T003 Install and configure shadcn/ui and Tailwind CSS in `components.json`, `app/globals.css`, and `tailwind.config.ts`.
- [X] T004 Configure Drizzle ORM and Neon PostgreSQL dependencies and scripts in `package.json` and `src/db/index.ts`.
- [X] T005 [P] Configure environment variables for database, Auth.js, and application settings in `.env.example` and `src/config/env.ts`.
- [X] T006 [P] Configure ESLint, Prettier, and TypeScript strict mode in `eslint.config.mjs`, `.prettierrc.json`, and `tsconfig.json`.
- [X] T007 [P] Configure Vitest, React Testing Library, and test coverage in `vitest.config.ts` and `tests/setup.ts`.
- [X] T008 [P] Configure Playwright for mobile, tablet, and desktop journeys in `playwright.config.ts`.
- [X] T009 Copy the Grainpure brand asset to `public/logo.jpg` and verify it is available as the visible company logo.
- [X] T010 [P] Add database, formatting, linting, typecheck, unit, integration, and end-to-end scripts in `package.json`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build shared infrastructure that blocks every user story.

**CRITICAL**: No user-story implementation begins until this phase is complete.

- [X] T011 Create base Drizzle PostgreSQL schema types and controlled unit enums in `src/db/schema/enums.ts`.
- [X] T012 [P] Create User, Broker, and WarehouseSupervisor shared tables in `src/db/schema/users.ts` with active/deactivated timestamps and unique active-account constraints.
- [X] T013 [P] Create Customer and Product shared tables in `src/db/schema/catalog.ts` with Broker ownership, one self-customer constraint, non-negative price, controlled unit, and active/deactivated timestamps.
- [X] T014 [P] Create Order, OrderItem, and status-history tables in `src/db/schema/orders.ts` with append-only status history and non-negative quantities.
- [X] T015 [P] Create Dispatch, DispatchItem, reversal, ReplacementRecord, and AuditEvent tables in `src/db/schema/operations.ts` with append-only operational history.
- [X] T016 [P] Create Invitation table in `src/db/schema/invitations.ts` with role linkage, hashed token only, PENDING/USED/REVOKED/EXPIRED status, and seven-day expiry.
- [X] T017 Create Drizzle migration configuration and initial migration in `drizzle.config.ts` and `src/db/migrations/`.
- [X] T018 [P] Add database seed data for Admin, Brokers, Supervisors, customers, and products in `src/db/seed.ts`.
- [X] T019 Configure Auth.js credentials sessions and role presence in `src/auth/auth.ts` and `app/api/auth/[...nextauth]/route.ts`.
- [X] T020 Implement password hashing and active-account login checks in `src/auth/password.ts` and `src/auth/credentials.ts`.
- [X] T021 Implement centralized role and ownership authorization helpers in `src/auth/authorization.ts`.
- [X] T022 Add protected route and API guards for ADMIN, BROKER, and WAREHOUSE_SUPERVISOR roles in `src/auth/guards.ts` and `src/middleware.ts`.
- [X] T023 Implement shared API validation and safe error formatting in `src/lib/api-errors.ts` and `src/lib/validation.ts`.
- [X] T024 [P] Implement structured redacted audit logging in `src/lib/audit-log.ts` and `src/lib/logger.ts`.
- [X] T025 [P] Create shared loading, empty, success, warning, and failure UI states in `app/components/feedback/`.
- [X] T026 [P] Create the responsive branded application shell using `public/logo.jpg` in `app/components/layout/AppShell.tsx`.
- [X] T027 [P] Configure test database isolation and transaction cleanup in `tests/integration/setup.ts`.
- [X] T028 [P] Add integration helpers for authenticated role sessions and database fixtures in `tests/helpers/auth.ts` and `tests/helpers/fixtures.ts`.

**Checkpoint**: Foundation ready - user-story implementation can begin in parallel.

---

## Phase 3: User Story 1 - User Onboarding and Role Access (Priority: P1) MVP

**Goal**: Admins can onboard role-specific users securely, and protected pages/actions enforce role and activation boundaries.

**Independent Test**: Invite and activate one Broker and one Warehouse Supervisor, sign in, deactivate one account, and verify role-specific pages and protected actions are denied.

### Tests for User Story 1

- [X] T029 [P] [US1] Write invitation validation and expiry unit tests in `tests/unit/invitations.test.ts`.
- [X] T030 [P] [US1] Write role and account authorization unit tests in `tests/unit/authorization.test.ts`.
- [X] T031 [P] [US1] Write invitation activation integration tests in `tests/integration/invitations.test.ts`.
- [X] T032 [P] [US1] Write account deactivation and protected-route end-to-end tests in `tests/e2e/user-onboarding.spec.ts`.

### Implementation for User Story 1

- [X] T033 [P] [US1] Implement hashed, unique, seven-day, single-use invitation lifecycle in `src/features/invitations/invitation-service.ts`.
- [X] T034 [P] [US1] Implement Broker and WarehouseSupervisor account creation/deactivation in `src/features/users/user-service.ts`.
- [X] T035 [US1] Implement admin invitation and resend/revoke route handlers in `app/api/admin/invitations/route.ts` and `app/api/admin/invitations/[id]/route.ts`.
- [X] T036 [US1] Implement direct account creation and account-management route handlers in `app/api/admin/users/route.ts` and `app/api/admin/users/[id]/route.ts`.
- [X] T037 [US1] Implement single-use activation and password setup route handling in `app/api/auth/invitations/[id]/activate/route.ts`.
- [X] T038 [US1] Build the Admin account and invitation management page in `app/admin/users/page.tsx`.
- [X] T039 [P] [US1] Build invitation and activation UI components in `app/(auth)/activate/page.tsx` and `app/components/invitations/`.
- [X] T040 [P] [US1] Build role-specific dashboard shells in `app/admin/page.tsx`, `app/broker/page.tsx`, and `app/warehouse/page.tsx`.
- [X] T041 [US1] Add authentication, deactivation, invitation, and authorization audit events in `src/features/invitations/audit.ts` and `src/features/users/audit.ts`.

**Checkpoint**: At this point, User Story 1 is fully functional and testable independently.

---

## Phase 4: User Story 2 - Broker Customer and Order Management (Priority: P1)

**Goal**: A Broker can securely maintain owned customers and create, edit, submit, or cancel orders with captured prices and item totals.

**Independent Test**: Create a Broker customer and self-customer, submit a multi-product order, edit it before approval, and confirm totals and history remain consistent.

### Tests for User Story 2

- [X] T042 [P] [US2] Write customer ownership and self-customer unit tests in `tests/unit/customer-management.test.ts`.
- [X] T043 [P] [US2] Write order item capture, quantity, and total unit tests in `tests/unit/order-calculation.test.ts`.
- [X] T044 [P] [US2] Write Broker order ownership integration tests in `tests/integration/broker-orders.test.ts`.
- [X] T045 [P] [US2] Write the Broker order journey end-to-end test in `tests/e2e/broker-order.spec.ts`.

### Implementation for User Story 2

- [X] T046 [P] [US2] Implement Broker-scoped customer CRUD and separate self-customer validation in `src/features/customers/customer-service.ts`.
- [X] T047 [P] [US2] Implement active-product selection and controlled-unit validation in `src/features/products/product-selection.ts`.
- [X] T048 [US2] Implement customer route handlers with ownership checks in `app/api/customers/route.ts` and `app/api/customers/[id]/route.ts`.
- [X] T049 [US2] Implement draft order creation and immutable order-item capture in `src/features/orders/order-service.ts`.
- [X] T050 [US2] Implement order edit history and status-history append operations in `src/features/orders/order-history.ts`.
- [X] T051 [US2] Implement submit, cancel, and pre-approval edit route handlers in `app/api/orders/route.ts` and `app/api/orders/[id]/route.ts`.
- [X] T052 [US2] Implement Broker order search and detail data queries in `src/features/orders/order-queries.ts`.
- [X] T053 [P] [US2] Build the Broker customer management page in `app/broker/customers/page.tsx`.
- [X] T054 [P] [US2] Build the multi-product order form with unit and captured-price feedback in `app/broker/orders/new/page.tsx`.
- [X] T055 [P] [US2] Build the Broker order list, detail, edit, submit, and cancellation UI in `app/broker/orders/page.tsx` and `app/broker/orders/[id]/page.tsx`.
- [X] T056 [US2] Add Broker order creation, edit, submission, and cancellation audit events in `src/features/orders/audit.ts`.

**Checkpoint**: At this point, User Story 2 is fully functional and testable independently.

---

## Phase 5: User Story 3 - Admin Review and Approval (Priority: P1)

**Goal**: Admins can approve or reject submitted orders while decisions, status, and approved-item locks remain auditable and enforced.

**Independent Test**: Approve and reject separate submitted orders and verify approved items are locked while rejected orders return to the Broker for correction.

### Tests for User Story 3

- [X] T057 [P] [US3] Write status-transition unit tests for approval, rejection, resubmission, and cancellation in `tests/unit/order-transitions.test.ts`.
- [X] T058 [P] [US3] Write Admin approval/rejection authorization and history integration tests in `tests/integration/admin-orders.test.ts`.
- [X] T059 [P] [US3] Write approved-order edit-lock end-to-end tests in `tests/e2e/admin-order-review.spec.ts`.

### Implementation for User Story 3

- [X] T060 [P] [US3] Implement explicit DRAFT/PENDING_APPROVAL/APPROVED/REJECTED/CANCELLED state transitions in `src/features/orders/order-transitions.ts`.
- [X] T061 [P] [US3] Implement Admin approval and rejection services in `src/features/orders/review-service.ts`.
- [X] T062 [US3] Implement approval and rejection route handlers in `app/api/admin/orders/[id]/approve/route.ts` and `app/api/admin/orders/[id]/reject/route.ts`.
- [X] T063 [US3] Implement append-only approval, rejection, and status-history records in `src/features/orders/status-history.ts`.
- [X] T064 [P] [US3] Implement approved-order reversal and replacement snapshot workflow in `src/features/orders/replacement-service.ts`.
- [X] T065 [US3] Implement the authorized approved-order replacement route in `app/api/admin/orders/[id]/replacement/route.ts`.
- [X] T066 [P] [US3] Build the Admin submitted-order review queue in `app/admin/orders/page.tsx`.
- [X] T067 [P] [US3] Build approval, rejection reason, history, and replacement UI in `app/admin/orders/[id]/page.tsx`.
- [X] T068 [US3] Prevent ordinary Broker edits and deletions of approved order items in `src/features/orders/order-service.ts`.

**Checkpoint**: At this point, User Story 3 is fully functional and testable independently.

---

## Phase 6: User Story 4 - Warehouse Dispatch Management (Priority: P1)

**Goal**: Warehouse Supervisors can make full or partial dispatches safely, with immutable history, atomic pending quantities, final completion, and authorized reversals.

**Independent Test**: Dispatch partially, dispatch the remainder, attempt over-dispatch and concurrent last-balance submissions, and verify one success, reversal history, and Completed status.

### Tests for User Story 4

- [X] T069 [P] [US4] Write positive, zero, negative, mismatched-unit, and overbalance dispatch validation unit tests in `tests/unit/dispatch-validation.test.ts`.
- [X] T070 [P] [US4] Write concurrent last-quantity dispatch integration tests in `tests/integration/dispatch-concurrency.test.ts`.
- [X] T071 [P] [US4] Write reversal and pending-recalculation integration tests in `tests/integration/dispatch-reversal.test.ts`.
- [X] T072 [P] [US4] Write Warehouse partial-dispatch end-to-end tests in `tests/e2e/warehouse-dispatch.spec.ts`.

### Implementation for User Story 4

- [X] T073 [P] [US4] Implement dispatch balance and controlled-unit validation in `src/features/dispatches/dispatch-validation.ts`.
- [X] T074 [US4] Implement transaction-safe row locking and compare-and-reserve dispatch mutation in `src/features/dispatches/dispatch-service.ts`.
- [X] T075 [US4] Implement separate dispatch items, unique dispatch numbers, and append-only records in `src/features/dispatches/dispatch-record.ts`.
- [X] T076 [US4] Implement dispatched/pending quantity recalculation and automatic Completed status in `src/features/dispatches/dispatch-balances.ts`.
- [X] T077 [US4] Implement authorized reversal entries and atomic pending restoration in `src/features/dispatches/reversal-service.ts`.
- [X] T078 [US4] Implement Warehouse dispatch and reversal route handlers in `app/api/warehouse/orders/[id]/dispatches/route.ts` and `app/api/warehouse/dispatches/[id]/reversal/route.ts`.
- [X] T079 [P] [US4] Implement the Admin dispatch reversal route in `app/api/admin/dispatches/[id]/reversal/route.ts`.
- [X] T080 [P] [US4] Build the approved-order dispatch form and pending-balance UI in `app/warehouse/orders/[id]/dispatch/page.tsx`.
- [X] T081 [P] [US4] Build dispatch and reversal history UI in `app/warehouse/dispatches/page.tsx` and `app/warehouse/orders/[id]/history/page.tsx`.
- [X] T082 [US4] Add dispatch, completion, conflict, and reversal audit events in `src/features/dispatches/audit.ts`.

**Checkpoint**: At this point, User Story 4 is fully functional and testable independently.

---

## Phase 7: User Story 5 - Role Dashboards, Search, and Operational History (Priority: P2)

**Goal**: Authorized users see role-relevant dashboards, searchable and paginated records, and operational history without cross-role or Broker dispatch-data exposure.

**Independent Test**: Seed records for all roles and verify dashboard counts, filters, sorting, pagination, history visibility, and cross-role access denial.

### Tests for User Story 5

- [X] T083 [P] [US5] Write role-scoped dashboard query unit tests in `tests/unit/dashboard-queries.test.ts`.
- [X] T084 [P] [US5] Write search/filter/pagination integration tests in `tests/integration/search.test.ts`.
- [X] T085 [P] [US5] Write cross-role dashboard and data-leak end-to-end tests in `tests/e2e/role-dashboards.spec.ts`.

### Implementation for User Story 5

- [X] T086 [P] [US5] Implement indexed status, identity, Broker, customer, product, and date search queries in `src/features/orders/order-queries.ts`.
- [X] T087 [P] [US5] Implement cursor/offset pagination and sorting helpers in `src/lib/pagination.ts`.
- [X] T088 [P] [US5] Implement Admin dashboard aggregates and recent order/dispatch queries in `src/features/dashboards/admin-dashboard.ts`.
- [X] T089 [US5] Implement Broker dashboard and status-only detail projections in `src/features/dashboards/broker-dashboard.ts`.
- [X] T090 [P] [US5] Implement Warehouse approved, partial, pending, and recent-dispatch queries in `src/features/dashboards/warehouse-dashboard.ts`.
- [X] T091 [US5] Implement role-protected dashboard route handlers in `app/api/admin/dashboard/route.ts`, `app/api/broker/dashboard/route.ts`, and `app/api/warehouse/dashboard/route.ts`.
- [X] T092 [US5] Implement shared role-aware search route handling in `app/api/orders/search/route.ts`.
- [X] T093 [P] [US5] Build the responsive Admin dashboard in `app/admin/page.tsx`.
- [X] T094 [P] [US5] Build the Broker status-only dashboard and order history UI in `app/broker/page.tsx` and `app/broker/orders/page.tsx`.
- [X] T095 [P] [US5] Build the Warehouse approved/partial-work dashboard in `app/warehouse/page.tsx`.
- [X] T096 [P] [US5] Build reusable search, filter, sort, and pagination controls in `app/components/data/`.

**Checkpoint**: All user stories are independently functional and role boundaries are validated.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Finish shared quality, accessibility, recovery, performance, and documentation work.

- [X] T097 [P] Add database indexes for active accounts, invitation expiry, order status/search, and dispatch lookups in `src/db/migrations/`.
- [X] T098 [P] Improve responsive and keyboard-accessible states across all pages in `app/components/` and `app/globals.css`.
- [X] T099 [P] Add loading skeletons and empty/error feedback to all dashboards and data tables in `app/components/feedback/`.
- [X] T100 [P] Add redaction and sensitive-field exclusions to structured audit output in `src/lib/audit-log.ts`.
- [X] T101 [P] Add backup and transaction-safe recovery documentation in `docs/operations.md`.
- [X] T102 [P] Document environment setup and database migration/recovery commands in `README.md` and `.env.example`.
- [X] T103 [P] Add final unit and integration coverage for shared error and permission behavior in `tests/unit/` and `tests/integration/`.
- [X] T104 Run format and lint checks with `npm run format:check` and `npm run lint`.
- [X] T105 Run strict type checking and unit tests with `npm run typecheck` and `npm test`.
- [X] T106 Run database integration tests and concurrent dispatch checks with `npm run test:integration`.
- [X] T107 Run complete Playwright responsive and accessibility journeys with `npm run test:e2e`.
- [X] T108 Validate the documented setup and operational workflows in `specs/001-grainpure-order-portal/quickstart.md`.
- [X] T109 [P] Verify `public/logo.jpg` branding appears wherever a visible company logo is required.

---

## Phase 9: Critical and High Severity Remediation

**Purpose**: Close the findings from specification analysis that block baseline functionality or expose core workflow gaps.

- [X] T110 [P] [US3] Add unit and integration coverage for approved-order replacement preserving original items, dispatch quantities, audit snapshots, identity, timestamp, and reason in `tests/unit/order-replacement.test.ts` and `tests/integration/admin-order-replacement.test.ts`.
- [X] T111 [P] [US5] Add benchmark tests proving common dashboards and filtered searches complete within 3 seconds under the documented normal-load fixture in `tests/integration/search-performance.test.ts` and `tests/e2e/performance.spec.ts`.
- [X] T112 Add an authentication, authorization, audit, and sensitive-data security review checklist and threat-model verification for protected routes and order APIs in `docs/security-review.md`.
- [X] T113 [P] Implement Admin customer and Product catalogue administration services and routes for create, edit, activate, deactivate, and controlled-unit or price management in `src/features/customers/admin-customer-service.ts`, `src/features/products/product-service.ts`, `app/api/admin/customers/`, and `app/api/admin/products/`.
- [X] T114 [P] [US3] Build the Admin customer and Product catalogue management UI in `app/admin/customers/page.tsx` and `app/admin/products/page.tsx`.
- [X] T115 Implement automated database backup configuration and a documented retention policy with transaction-safe scheduling in `src/db/backup.ts`, `docs/operations.md`, and `package.json`.
- [X] T116 Implement a tested database restore procedure that verifies migrated schema, referential integrity, and critical history data in `scripts/restore-database.ts`, `tests/integration/recovery.test.ts`, and `docs/operations.md`.
- [X] T117 [P] Add backup, restore, and recovery smoke commands to the documented environment workflow and expose them through package scripts in `package.json`, `.env.example`, and `specs/001-grainpure-order-portal/quickstart.md`.

## Phase 10: Authorization Remediation

**Purpose**: Prevent the legacy operational account mutation from crossing the System Admin boundary.

- [X] T118 [P] Add regression coverage for managed-role filtering in `tests/unit/authorization.test.ts`.
- [X] T119 Constrain the legacy account activation mutation to Broker and Warehouse Supervisor targets in `src/features/users/user-service.ts`.
- [X] T120 Add a role-scoped, idempotent System Admin seed path and a database singleton index in `src/db/seed.ts`, `src/db/schema/users.ts`, and `src/db/migrations/0014_system_admin_singleton.sql`.
- [X] T121 Add regression coverage for System Admin singleton provisioning in `tests/unit/authorization.test.ts`.
- [X] T122 Remove destructive fixture cleanup from production migration `src/db/migrations/0012_delete_filler_product_history.sql`; retain catalog retirement in the earlier migrations.
- [X] T123 Add regression coverage proving catalog cleanup cannot delete orders or operational history in `tests/unit/catalog-cleanup-migration.test.ts`.
- [X] T124 Add an isolated restore-target recovery verification command for migrated schema, referential integrity, and operational history in `scripts/verify-recovery.ts` and `package.json`.
- [X] T125 Document the isolated recovery check as a mandatory promotion gate in `docs/operations.md` and update `scripts/restore-database.ts` to require `RECOVERY_DATABASE_URL`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; starts immediately.
- **Foundational (Phase 2)**: Depends on Setup completion and blocks all user stories.
- **User Stories (Phase 3+)**: Start only after Foundational; US1-US4 are P1 and US5 is P2.
- **Polish (Phase 8)**: Depends on all required user-story phases being complete.

### User Story Dependencies

- **US1 (P1)**: No dependency on other stories after the foundation is complete.
- **US2 (P1)**: Depends on authenticated role infrastructure from US1 but can be independently tested with seeded Broker/Customer fixtures.
- **US3 (P1)**: Depends on submitted orders from US2 and shared authorization/audit infrastructure.
- **US4 (P1)**: Depends on approved orders from US3 and shared dispatch schema infrastructure.
- **US5 (P2)**: Integrates with completed stories but should use role-scoped projections so it remains independently testable.

### Within Each User Story

- Tests are written first and must fail before implementation.
- Models and domain validation precede services.
- Services precede route handlers.
- Route handlers precede UI integration.
- Story checkpoint validation follows all story tasks.

## Parallel Execution Examples

### Parallel Example: US1

- T029-T032: invitation, authorization, activation, deactivation, and E2E tests.
- T033-T034 and T039-T040: services and independent UI components after test scaffolding.

### Parallel Example: US2

- T042-T045: customer, calculation, ownership, and journey tests.
- T046-T047 and T053-T054: customer/service and independent customer/order UI work.

### Parallel Example: US3

- T057-T059: transition, authorization, history, and edit-lock tests.
- T061-T064 and T066-T067: review services, snapshots, and independent Admin UI work.

### Parallel Example: US4

- T069-T072: validation, concurrency, reversal, and E2E tests.
- T073-T075 and T079-T081: balance logic, records, Admin reversal route, and independent Warehouse UI work.

### Parallel Example: US5

- T083-T085: dashboard, search, and role-leak tests.
- T086-T090 and T093-T096: independent dashboard and data-table implementations.

## Implementation Strategy

### MVP First (User Story 1)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational.
3. Complete Phase 3: US1 onboarding and role access.
4. Stop and validate US1 independently before starting operational-order work.

### Incremental Delivery

1. Setup + Foundation.
2. Add US1 and validate onboarding/access.
3. Add US2 and validate Broker order creation and editing.
4. Add US3 and validate approval/rejection workflows.
5. Add US4 and validate atomic dispatch and reversal.
6. Add US5 and validate role dashboards/search/history.

### Parallel Team Strategy

- Developer A: US1 authentication/invitations and shared authorization.
- Developer B: US2 Broker customers/orders and US3 Admin review.
- Developer C: US4 dispatch/concurrency and US5 Warehouse/Admin/Broker dashboards.

## Notes

- [P] tasks use different files and have no dependency on unfinished tasks.
- User-story tasks use [US1]-[US5] labels for traceability.
- Setup and foundational tasks have no story labels.
- Every task starts with a checkbox and sequential Task ID.
- Every task description includes an exact file path.
- Commit after each task or a logical group of independently validated tasks.
- Stop at story checkpoints and run the corresponding tests before proceeding.
