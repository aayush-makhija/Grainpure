import type { OrderStatus } from "@/src/db/schema/orders";

const transitions: Record<OrderStatus, readonly OrderStatus[]> = {
  DRAFT: ["PENDING_APPROVAL"],
  PENDING_APPROVAL: ["APPROVED", "REJECTED", "CANCELLED"],
  APPROVED: ["COMPLETED"],
  REJECTED: ["PENDING_APPROVAL"],
  CANCELLED: [],
  COMPLETED: ["APPROVED"],
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus) {
  return transitions[from].includes(to);
}

export function transitionOrder(from: OrderStatus, to: OrderStatus): OrderStatus {
  if (!canTransitionOrder(from, to)) throw new Error("INVALID_STATE");
  return to;
}

export function assertOrderTransition(from: OrderStatus, to: OrderStatus) {
  transitionOrder(from, to);
}

export function assertReviewRevision(currentRevision: number, expectedRevision: number) {
  if (currentRevision !== expectedRevision) throw new Error("STALE_REVIEW");
}

export function recordStatusTransition<T>(
  from: OrderStatus,
  to: OrderStatus,
  append: (previousStatus: OrderStatus, newStatus: OrderStatus) => T | Promise<T>,
) {
  assertOrderTransition(from, to);
  return append(from, to);
}
