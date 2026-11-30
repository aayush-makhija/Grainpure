# Implementation Plan: Grainpure Order Portal

**Branch**: `001-grainpure-order-portal` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

## Summary

Build a responsive, role-based Grainpure order management portal for Admin, Broker, and Warehouse Supervisor workflows. The implementation uses Next.js App Router, TypeScript, React, shadcn/ui, Tailwind CSS, Neon PostgreSQL, and an explicit relational data model. Core safeguards include server-side authorization, audit-preserving status and dispatch history, captured order prices, controlled units, and transactional dispatch concurrency prevention.

## Technical Context

**Language/Version**: TypeScript 5.x; Node.js 20+; React 19-compatible Next.js release

**Primary Dependencies**: Next.js, React, shadcn/ui, Tailwind CSS, Auth.js, Drizzle ORM

**Storage**: Neon PostgreSQL with migrations and transaction support

**Testing**: Vitest, React Testing Library, Playwright, database integration tests

**Target Platform**: Responsive web; supported modern desktop and mobile browsers

**Project Type**: Web application with Next.js UI, server route handlers, and managed database

**Performance Goals**: Common dashboards and searches within 3 seconds; primary Broker submission workflow under 5 minutes

**Constraints**: Atomic dispatch reservations; role and ownership authorization; append-only operational history; no dispatch information exposed to Brokers; responsive and accessible UI; logo.jpg used for branding

**Scale/Scope**: Initial operational portal for three roles, customers, products, orders, invitations, dispatches, audits, and dashboards

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Gate                                    | Status | Evidence                                                                                                       |
| --------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------- |
| Human-centered order tracking           | Pass   | Role dashboards, clear status, loading/empty/error states, responsive keyboard-accessible shadcn/ui components |
| Explicit boundaries and validated state | Pass   | Server authorization, Drizzle schemas, transaction boundaries, state-transition and quantity validation        |
| Test-first delivery                     | Pass   | Acceptance/unit/integration/E2E test strategy in research and quickstart                                       |
| Clean modular evolution                 | Pass   | Feature-oriented Next.js routes and services; small authorization, order, and dispatch modules                 |
| Observability and visual quality        | Pass   | Grainpure branding, structured redacted audit logs, visible feedback and action states                         |
| Quality workflow                        | Pass   | Format, lint, typecheck, unit, integration, and E2E gates                                                      |

## Project Structure

### Documentation (this feature)

```text
specs/001-grainpure-order-portal/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── README.md
└── tasks.md
```

### Source Code (repository root)

```text
app/
├── (auth)/
├── admin/
├── broker/
├── warehouse/
├── api/
└── components/

src/
├── auth/
├── db/
│   ├── schema/
│   └── migrations/
├── features/
│   ├── customers/
│   ├── dispatches/
│   ├── invitations/
│   ├── orders/
│   └── products/
├── lib/
└── config/

public/
└── logo.jpg

tests/
├── unit/
├── integration/
└── e2e/
```

**Structure Decision**: Use a single Next.js web application. Server components and route handlers own protected reads and mutations; feature modules contain domain logic and authorization helpers. This keeps the initial release maintainable without duplicating frontend/backend contracts.

## Complexity Tracking

No constitution violations require justification. The append-only dispatch, status, reversal, and replacement records are required complexity, not avoidable architectural duplication.
