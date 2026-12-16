-- Ensure every write that can change a pending review invalidates its revision,
-- including writes from application versions that predate the review protocol.
CREATE OR REPLACE FUNCTION bump_pending_order_review_revision()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  target_order_id uuid;
  current_status order_status;
BEGIN
  IF TG_TABLE_NAME = 'orders' THEN
    IF TG_OP = 'UPDATE'
       AND NEW.status IS DISTINCT FROM OLD.status
       AND NOT (
         (OLD.status = 'DRAFT' AND NEW.status = 'PENDING_APPROVAL') OR
         (OLD.status = 'PENDING_APPROVAL' AND NEW.status IN ('APPROVED', 'REJECTED', 'CANCELLED')) OR
         (OLD.status = 'REJECTED' AND NEW.status = 'PENDING_APPROVAL')
       ) THEN
      RAISE EXCEPTION 'Invalid order status transition: % -> %', OLD.status, NEW.status
        USING ERRCODE = 'check_violation';
    END IF;
    IF TG_OP = 'UPDATE'
       AND OLD.status = 'PENDING_APPROVAL'
       AND (NEW.customer_id IS DISTINCT FROM OLD.customer_id
            OR NEW.total_amount IS DISTINCT FROM OLD.total_amount
            OR NEW.status IS DISTINCT FROM OLD.status) THEN
      NEW.review_revision := GREATEST(NEW.review_revision, OLD.review_revision + 1);
    END IF;
    RETURN NEW;
  END IF;

  IF current_setting('grainpure.allow_order_replacement', true) = 'on' THEN
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  END IF;

  IF TG_OP = 'UPDATE'
     AND NEW.product_id IS NOT DISTINCT FROM OLD.product_id
     AND NEW.quantity IS NOT DISTINCT FROM OLD.quantity
     AND NEW.captured_unit_price IS NOT DISTINCT FROM OLD.captured_unit_price
     AND NEW.captured_unit IS NOT DISTINCT FROM OLD.captured_unit
     AND NEW.item_total IS NOT DISTINCT FROM OLD.item_total THEN
    RETURN NEW;
  END IF;

  target_order_id := CASE WHEN TG_OP = 'DELETE' THEN OLD.order_id ELSE NEW.order_id END;
  UPDATE orders
     SET review_revision = review_revision + 1
   WHERE id = target_order_id
     AND status = 'PENDING_APPROVAL';
  IF NOT FOUND THEN
    SELECT status INTO current_status FROM orders WHERE id = target_order_id FOR UPDATE;
    IF current_status IN ('APPROVED', 'CANCELLED', 'COMPLETED') THEN
      RAISE EXCEPTION 'Order items cannot be changed after review';
    END IF;
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER orders_review_write_fence
BEFORE UPDATE OF customer_id, total_amount, status ON orders
FOR EACH ROW EXECUTE FUNCTION bump_pending_order_review_revision();
--> statement-breakpoint
CREATE TRIGGER order_items_review_write_fence
BEFORE INSERT OR UPDATE OR DELETE ON order_items
FOR EACH ROW EXECUTE FUNCTION bump_pending_order_review_revision();
