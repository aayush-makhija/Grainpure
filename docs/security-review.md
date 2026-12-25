# Security review checklist

Reviewed 2026-12-22 against protected route handlers and order APIs.

- [x] Every admin, broker, and warehouse API uses `requireSessionRole`.
- [x] Broker customer and order reads are ownership-scoped.
- [x] Approved-order replacement validates role, state, revision, idempotency, and dispatched quantity.
- [x] Dispatch mutations use transactions and row locks to prevent over-dispatch.
- [x] Broker projections exclude dispatch records and sensitive audit details.
- [x] Audit events use redacted structured details; passwords, tokens, and credentials are excluded.
- [x] Input schemas validate IDs, quantities, units, prices, and free-text bounds.
- [x] Sensitive error responses do not expose database or authorization internals.

Threat-model conclusion: the baseline protected-route, authorization, audit, and sensitive-data controls are present. Re-review after adding new external integrations or roles.
