import {
  check,
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { dispatchKindEnum } from "./enums";
import { orders, orderItems } from "./orders";
import { users, warehouseSupervisors } from "./users";

export const dispatches = pgTable(
  "dispatches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    dispatchNumber: varchar("dispatch_number", { length: 40 }).notNull().unique(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    supervisorId: uuid("supervisor_id")
      .notNull()
      .references(() => warehouseSupervisors.id, { onDelete: "restrict" }),
    kind: dispatchKindEnum("kind").notNull().default("DISPATCH"),
    dispatchedAt: timestamp("dispatched_at", { withTimezone: true }).notNull().defaultNow(),
    remarks: text("remarks"),
    correctionReason: text("correction_reason"),
    correctedById: uuid("corrected_by_id").references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("dispatches_order_idx").on(table.orderId, table.dispatchedAt),
    index("dispatches_supervisor_idx").on(table.supervisorId),
  ],
);

export const dispatchItems = pgTable(
  "dispatch_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    dispatchId: uuid("dispatch_id")
      .notNull()
      .references(() => dispatches.id, { onDelete: "restrict" }),
    orderItemId: uuid("order_item_id")
      .notNull()
      .references(() => orderItems.id, { onDelete: "restrict" }),
    quantity: numeric("quantity", { precision: 14, scale: 3 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("dispatch_items_dispatch_idx").on(table.dispatchId),
    check("dispatch_items_quantity_whole", sql`${table.quantity} = trunc(${table.quantity})`),
  ],
);

export const reversalReferences = pgTable("reversal_references", {
  id: uuid("id").primaryKey().defaultRandom(),
  dispatchId: uuid("dispatch_id")
    .notNull()
    .references(() => dispatches.id, { onDelete: "restrict" }),
  reversedDispatchId: uuid("reversed_dispatch_id")
    .notNull()
    .references(() => dispatches.id, { onDelete: "restrict" }),
  reason: text("reason").notNull(),
  createdById: uuid("created_by_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const replacementRecords = pgTable(
  "replacement_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    actorId: uuid("actor_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    idempotencyKey: uuid("idempotency_key").notNull(),
    requestFingerprint: text("request_fingerprint").notNull(),
    reason: text("reason").notNull(),
    previousSnapshot: text("previous_snapshot").notNull(),
    replacementSnapshot: text("replacement_snapshot").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("replacement_records_order_idempotency_unique").on(
      table.orderId,
      table.idempotencyKey,
    ),
  ],
);

export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    actorRole: varchar("actor_role", { length: 40 }),
    eventType: varchar("event_type", { length: 80 }).notNull(),
    entityType: varchar("entity_type", { length: 80 }).notNull(),
    entityId: uuid("entity_id"),
    details: text("details"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("audit_events_entity_idx").on(table.entityType, table.entityId),
    index("audit_events_created_idx").on(table.createdAt),
  ],
);
