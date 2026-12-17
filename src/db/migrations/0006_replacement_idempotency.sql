ALTER TABLE "replacement_records" ADD COLUMN "idempotency_key" uuid;--> statement-breakpoint
ALTER TABLE "replacement_records" ADD COLUMN "request_fingerprint" text;--> statement-breakpoint
UPDATE "replacement_records"
SET "idempotency_key" = gen_random_uuid(),
    "request_fingerprint" = 'legacy:' || "id"::text;--> statement-breakpoint
ALTER TABLE "replacement_records" ALTER COLUMN "idempotency_key" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "replacement_records" ALTER COLUMN "request_fingerprint" SET NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "replacement_records_order_idempotency_unique"
ON "replacement_records" USING btree ("order_id", "idempotency_key");
