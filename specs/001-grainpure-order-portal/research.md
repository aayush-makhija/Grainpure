# Phase 0 Research: Grainpure Order Portal

## Decision: Next.js application architecture

- **Decision:** Use Next.js App Router with server components and route handlers, TypeScript, React, shadcn/ui, and Tailwind CSS.
- **Rationale:** It provides a unified web application, server-side authorization, server-side data access, and responsive accessible UI under one maintainable TypeScript codebase.
- **Alternatives considered:** Separate REST backend and React SPA; rejected as unnecessary deployment and integration complexity for the initial release.

## Decision: Neon PostgreSQL persistence

- **Decision:** Use Neon PostgreSQL and Drizzle ORM with server-side transactions.
- **Rationale:** Neon provides managed PostgreSQL, serverless scaling, backups, and relational constraints needed for atomic dispatch and audit-preserving workflows. Drizzle gives explicit SQL, migrations, and TypeScript types.
- **Alternatives considered:** Prisma; capable but more abstraction than needed for high-integrity dispatch transactions. Raw SQL; flexible but slower to maintain and weaker type support.

## Decision: Authentication and authorization

- **Decision:** Use Auth.js for secure sessions, bcrypt or Argon2-compatible password hashing, database-backed invitations, and centralized role/ownership authorization helpers.
- **Rationale:** Auth.js integrates with Next.js and supports credentials-based onboarding. Server-side authorization checks remain mandatory for every route handler and protected page.
- **Alternatives considered:** Clerk or external auth SaaS; deferred because it adds a service dependency not required by the specification.

## Decision: Controlled units and price capture

- **Decision:** Store products with a controlled unit enum and snapshot unit price and item total on each order item.
- **Rationale:** This prevents later product price or unit changes from altering historical order values and permits dispatch-unit validation.
- **Alternatives considered:** Deriving historical prices dynamically; rejected because it breaks audit integrity.

## Decision: Atomic dispatch and corrections

- **Decision:** Dispatch mutations use PostgreSQL transactions, row-locking or a comparable compare-and-reserve strategy, and append-only dispatch and reversal records.
- **Rationale:** This is the safest way to prevent over-dispatch under concurrency and preserve the original dispatch history.
- **Alternatives considered:** Optimistic UI checks; rejected because they cannot prevent concurrent server-side over-dispatch.

## Decision: Audit history

- **Decision:** Use append-only status-history, audit-event, dispatch, reversal, and replacement tables or records. Ordinary workflows use soft deletion only where permitted.
- **Rationale:** Approval, rejection, correction, and dispatch decisions must remain available without silent mutation.
- **Alternatives considered:** Updating existing records with last-modified fields; rejected for regulated operational history requirements.

## Decision: Testing stack

- **Decision:** Use Vitest and React Testing Library for unit/component tests, Playwright for end-to-end journeys, and database integration tests against an isolated PostgreSQL test database.
- **Rationale:** It covers validation, permissions, UI behavior, persistence, and cross-boundary workflows specified in the constitution.
- **Alternatives considered:** Unit tests only; rejected because critical authorization and dispatch flows span UI, API, and database boundaries.

## Decision: Performance and observability

- **Decision:** Add indexed server queries, pagination, structured application logs, redaction, loading skeletons, and empty/error states.
- **Rationale:** Indexed filtered queries and pagination support 3-second search targets, while structured logs and redaction meet audit and failure requirements.
- **Alternatives considered:** Client-side filtering or unpaginated queries; rejected for scale, permission, and performance risks.

## Decision: Deployment

- **Decision:** Keep deployment unspecified until infrastructure requirements are finalized. The application will remain compatible with Vercel-style Next.js hosting and Neon-hosted PostgreSQL.
- **Rationale:** The specification does not require a hosting provider and the stack should remain portable.
- **Alternatives considered:** A selected cloud provider; deferred until environment, billing, and operations owners are identified.
