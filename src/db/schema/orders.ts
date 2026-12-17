import {
  check,
  index,
  integer,
  numeric,
  pgTable,
  pgSequence,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { orderStatusEnum } from "./enums";
import { customers, products } from "./catalog";
import { brokers, users } from "./users";

export type OrderStatus = (typeof orderStatusEnum.enumValues)[number];

export const orderNumberSequence = pgSequence("order_number_seq", { startWith: 1 });

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderNumber: varchar("order_number", { length: 40 }).unique(),
    brokerId: uuid("broker_id")
      .notNull()
      .references(() => brokers.id, { onDelete: "restrict" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    status: orderStatusEnum("status").notNull().default("DRAFT"),
    reviewRevision: integer("review_revision").notNull().default(0),
    totalAmount: numeric("total_amount", { precision: 16, scale: 2 }).notNull().default("0"),
    rejectionReason: text("rejection_reason"),
    approvalActorId: uuid("approval_actor_id").references(() => users.id, { onDelete: "restrict" }),
    rejectionActorId: uuid("rejection_actor_id").references(() => users.id, {
      onDelete: "restrict",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    rejectedAt: timestamp("rejected_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  },
  (table) => [
    index("orders_status_submitted_idx").on(table.status, table.submittedAt),
    index("orders_broker_status_idx").on(table.brokerId, table.status),
    index("orders_customer_idx").on(table.customerId),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    quantity: numeric("quantity", { precision: 14, scale: 3 }).notNull(),
    capturedUnitPrice: numeric("captured_unit_price", { precision: 14, scale: 2 }).notNull(),
    capturedUnit: varchar("captured_unit", { length: 20 }).notNull(),
    itemTotal: numeric("item_total", { precision: 16, scale: 2 }).notNull(),
    dispatchedQuantity: numeric("dispatched_quantity", { precision: 14, scale: 3 })
      .notNull()
      .default("0"),
    pendingQuantity: numeric("pending_quantity", { precision: 14, scale: 3 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("order_items_quantity_nonnegative", sql`${table.quantity} >= 0`),
    check("order_items_dispatched_nonnegative", sql`${table.dispatchedQuantity} >= 0`),
    check("order_items_quantity_whole", sql`${table.quantity} = trunc(${table.quantity})`),
    check(
      "order_items_dispatched_whole",
      sql`${table.dispatchedQuantity} = trunc(${table.dispatchedQuantity})`,
    ),
    check(
      "order_items_pending_whole",
      sql`${table.pendingQuantity} = trunc(${table.pendingQuantity})`,
    ),
  ],
);

export const orderStatusHistory = pgTable(
  "order_status_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    previousStatus: orderStatusEnum("previous_status").notNull(),
    newStatus: orderStatusEnum("new_status").notNull(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "restrict" }),
    source: varchar("source", { length: 80 }).notNull(),
    remarks: text("remarks"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("order_status_history_order_idx").on(table.orderId, table.createdAt)],
);
