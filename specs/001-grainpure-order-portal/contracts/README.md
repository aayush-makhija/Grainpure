# API Contracts: Grainpure Order Portal

The implementation should use server route handlers with role-aware authorization. The following endpoints are contract categories, not a required path layout.

## Authentication and invitations

- `POST /auth/sign-in`
- `POST /auth/invitations/{id}/activate`
- `POST /admin/invitations`
- `POST /admin/invitations/{id}/resend`
- `POST /admin/invitations/{id}/revoke`

Authorization: Admin-only invitation management; activation links are single-use and expire after 7 days.

## Accounts and profiles

- `GET /admin/users`
- `POST /admin/users`
- `PATCH /admin/users/{id}`
- `POST /admin/users/{id}/deactivate`

Authorization: Admin-only.

## Customers

- `GET|POST /customers`
- `GET|PATCH /customers/{id}`
- `POST /customers/{id}/deactivate`

Broker scope: only customers owned by the authenticated Broker. Admin may manage all customers.

## Products

- `GET /products`
- `POST|PATCH /admin/products`
- `POST /admin/products/{id}/activate|deactivate`

Only active products may be added to a new order. Unit is selected from a controlled list.

## Orders

- `GET /orders`
- `POST /orders`
- `GET /orders/{id}`
- `PATCH /orders/{id}`
- `POST /orders/{id}/submit`
- `POST /orders/{id}/cancel`
- `POST /admin/orders/{id}/approve`
- `POST /admin/orders/{id}/reject`
- `POST /admin/orders/{id}/replacement`

All mutations enforce role and ownership. Approved items cannot be changed by ordinary Broker workflows. Rejected orders may be corrected and resubmitted.

## Dispatches

- `POST /warehouse/orders/{id}/dispatches`
- `GET /warehouse/dispatches`
- `GET /warehouse/orders/{id}/dispatch-history`
- `POST /warehouse/dispatches/{id}/reversal`
- `POST /admin/dispatches/{id}/reversal`

Dispatch quantities must be positive, use the order item's controlled unit, and remain within the latest pending quantity. Dispatch and reversal mutations must run atomically and reject concurrency races.

## Dashboards and search

- `GET /admin/dashboard`
- `GET /broker/dashboard`
- `GET /warehouse/dashboard`
- `GET /orders/search`

Requests use cursor or offset pagination and support sorting and filters for order identity, Broker, customer, product, status, and relevant dates.

## Shared error format

```json
{
  "error": {
    "code": "VALIDATION_ERROR | PERMISSION_DENIED | CONFLICT | NOT_FOUND | INVALID_STATE | INTERNAL_ERROR",
    "message": "Actionable safe message",
    "fieldErrors": {}
  }
}
```

Protected data must not be included in errors. Concurrency conflicts must identify stale quantity or state and require a fresh submission.
