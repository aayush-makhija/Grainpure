import type { DatabaseTransaction } from "@/src/db";
import { appendOrderStatusHistory } from "@/src/features/orders/order-history";
import type { OrderStatus } from "@/src/db/schema/orders";

export function recordOrderDecision(input: {
  orderId: string;
  previousStatus: OrderStatus;
  newStatus: OrderStatus;
  actorId: string;
  remarks?: string;
  tx: DatabaseTransaction;
}) {
  return appendOrderStatusHistory(
    {
      orderId: input.orderId,
      previousStatus: input.previousStatus,
      newStatus: input.newStatus,
      actorId: input.actorId,
      source: "ADMIN_REVIEW",
      remarks: input.remarks,
    },
    input.tx,
  );
}
