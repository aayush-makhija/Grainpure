import { pgEnum } from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["SYSTEM_ADMIN", "ADMIN", "BROKER", "WAREHOUSE_SUPERVISOR"]);
export const unitEnum = pgEnum("controlled_unit", ["KG", "QUINTAL", "TONNE", "BAG", "PIECE"]);
export const orderStatusEnum = pgEnum("order_status", [
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
  "COMPLETED",
]);
export const invitationStatusEnum = pgEnum("invitation_status", [
  "PENDING",
  "USED",
  "REVOKED",
  "EXPIRED",
]);
export const dispatchKindEnum = pgEnum("dispatch_kind", ["DISPATCH", "REVERSAL"]);
