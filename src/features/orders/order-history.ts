import { db } from "@/src/db";
import { orderStatusHistory } from "@/src/db/schema";

export async function appendOrderStatusHistory(input: {
  orderId: string;
  previousStatus:
    "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "REJECTED" | "CANCELLED" | "COMPLETED";
  newStatus: "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "REJECTED" | "CANCELLED" | "COMPLETED";
  actorId?: string;
  source: string;
  remarks?: string;
}) {
  const [record] = await db.insert(orderStatusHistory).values(input).returning();
  return record;
}
