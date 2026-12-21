# Data Model: Grainpure Order Portal

## User

- `id`: unique identifier
- `name`, `email`, `passwordHash`
- `role`: `ADMIN`, `BROKER`, `WAREHOUSE_SUPERVISOR`
- `active`: boolean
- `createdAt`, `updatedAt`, `deactivatedAt`

Validation: emails unique among active accounts; password is never stored in plaintext.

## Broker

- `id`, `userId` one-to-one
- `active`, timestamps

Relationships: owns customers and orders.

## WarehouseSupervisor

- `id`, `userId` one-to-one
- `active`, timestamps

Relationships: creates dispatches and authorized reversals.

## Customer

- `id`, `brokerId`, `name`, `email`, `phone`, billing address, delivery address
- `isSelfCustomer`, `active`, timestamps

Validation: owner is the Broker who creates or manages the customer; one separate self-customer may be created per Broker.

## Product

- `id`, `name`, `description`, `unitPrice`, `unit`, `active`, timestamps

Validation: unit comes from the controlled unit list; price is non-negative; inactive products remain historical records.

## Order

- `id`, `orderNumber` unique after submission
- `brokerId`, `customerId`, `status`, `totalAmount`, timestamps
- `submittedAt`, `approvedAt`, `rejectedAt`, `cancelledAt`
- `approvalActorId`, `rejectionActorId`, `rejectionReason`

Status transitions:

- `DRAFT -> PENDING_APPROVAL -> APPROVED | REJECTED | CANCELLED`
- `REJECTED -> PENDING_APPROVAL`
- `APPROVED -> COMPLETED` when all ordered quantities are dispatched
- `COMPLETED -> APPROVED` when an authorized dispatch reversal restores pending quantity
- No direct `DRAFT -> APPROVED`

## OrderItem

- `id`, `orderId`, `productId`, `quantity`, `capturedUnitPrice`, `itemTotal`
- `dispatchedQuantity`, `pendingQuantity`, timestamps

Validation: order, dispatched, and pending quantities are whole numbers; order and dispatch quantities are positive, dispatched progress is non-negative; unit matches the product snapshot unit; pending is derived atomically from ordered minus net dispatched quantity.

## Dispatch

- `id`, `dispatchNumber` unique
- `orderId`, `supervisorId`, `dispatchedAt`, `remarks`
- `kind`: `DISPATCH | REVERSAL`
- `correctionReason`, `correctedById` when reversal

## DispatchItem

- `id`, `dispatchId`, `orderItemId`, `quantity`

Reversal items retain the affected quantities and link to the original dispatch through a reversal reference. Ordinary users cannot permanently delete dispatch records.

## Invitation

- `id`, `email`, `role`, `tokenHash`, `status`, `expiresAt`
- `createdById`, `usedById`, timestamps

Validation: only a hashed token is stored; expiration is 7 days; status is `PENDING`, `USED`, `REVOKED`, or `EXPIRED`.

## OrderStatusHistory

- `id`, `orderId`, `previousStatus`, `newStatus`, `actorId`, `source`, `remarks`, `createdAt`

This record is append-only.

## AuditEvent

- `id`, `actorId`, `actorRole`, `eventType`, `entityType`, `entityId`, `details`, `createdAt`

Sensitive values and secrets are excluded or redacted. Authentication and authorization decisions are recorded.

## ReplacementRecord (approved-order corrections)

- `id`, `orderId`, `actorId`, `reason`, `previousSnapshot`, `replacementSnapshot`, `createdAt`

The previous order items remain in history and dispatch progress is never silently reduced.
