CREATE INDEX IF NOT EXISTS customers_broker_name_idx
  ON customers (broker_id, name);

CREATE INDEX IF NOT EXISTS products_active_name_idx
  ON products (active, name);

CREATE INDEX IF NOT EXISTS dispatch_items_order_item_idx
  ON dispatch_items (order_item_id, dispatch_id);

CREATE INDEX IF NOT EXISTS invitations_pending_expiry_idx
  ON invitations (expires_at)
  WHERE status = 'PENDING';
