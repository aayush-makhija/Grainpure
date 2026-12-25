CREATE TABLE IF NOT EXISTS "product_daily_prices" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE cascade,
  "price_date" timestamp NOT NULL,
  "unit" "controlled_unit" NOT NULL,
  "unit_price" numeric(14,2) NOT NULL,
  "created_by_id" uuid REFERENCES "users"("id") ON DELETE restrict,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "product_daily_prices_product_date_unit" UNIQUE ("product_id", "price_date", "unit")
);
