-- Hold both write tables through validation and every scale-zero conversion.
-- PostgreSQL's migrator runs each migration transactionally, so this lock is
-- released only after the conversion commits or the migration rolls back.
LOCK TABLE "order_items", "dispatch_items" IN ACCESS EXCLUSIVE MODE;--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "order_items"
    WHERE "quantity" <> trunc("quantity")
       OR "dispatched_quantity" <> trunc("dispatched_quantity")
       OR "pending_quantity" <> trunc("pending_quantity")
  ) OR EXISTS (
    SELECT 1 FROM "dispatch_items"
    WHERE "quantity" <> trunc("quantity")
  ) THEN
    RAISE EXCEPTION 'Cannot migrate fractional order or dispatch quantities. Correct existing records before retrying.';
  END IF;
END $$;
--> statement-breakpoint
ALTER TABLE "order_items" ALTER COLUMN "quantity" SET DATA TYPE numeric(14, 0);--> statement-breakpoint
ALTER TABLE "order_items" ALTER COLUMN "dispatched_quantity" SET DATA TYPE numeric(14, 0);--> statement-breakpoint
ALTER TABLE "order_items" ALTER COLUMN "dispatched_quantity" SET DEFAULT '0';--> statement-breakpoint
ALTER TABLE "order_items" ALTER COLUMN "pending_quantity" SET DATA TYPE numeric(14, 0);--> statement-breakpoint
ALTER TABLE "dispatch_items" ALTER COLUMN "quantity" SET DATA TYPE numeric(14, 0);
