ALTER TABLE "order_items" ALTER COLUMN "quantity" SET DATA TYPE numeric(14, 3);--> statement-breakpoint
ALTER TABLE "order_items" ALTER COLUMN "dispatched_quantity" SET DATA TYPE numeric(14, 3);--> statement-breakpoint
ALTER TABLE "order_items" ALTER COLUMN "dispatched_quantity" SET DEFAULT '0';--> statement-breakpoint
ALTER TABLE "order_items" ALTER COLUMN "pending_quantity" SET DATA TYPE numeric(14, 3);--> statement-breakpoint
ALTER TABLE "dispatch_items" ALTER COLUMN "quantity" SET DATA TYPE numeric(14, 3);--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_quantity_whole" CHECK ("order_items"."quantity" = trunc("order_items"."quantity"));--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_dispatched_whole" CHECK ("order_items"."dispatched_quantity" = trunc("order_items"."dispatched_quantity"));--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_pending_whole" CHECK ("order_items"."pending_quantity" = trunc("order_items"."pending_quantity"));--> statement-breakpoint
ALTER TABLE "dispatch_items" ADD CONSTRAINT "dispatch_items_quantity_whole" CHECK ("dispatch_items"."quantity" = trunc("dispatch_items"."quantity"));