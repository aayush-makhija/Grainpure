-- Permanently remove filler products and all dependent operational history.
CREATE TEMP TABLE filler_order_ids ON COMMIT DROP AS
SELECT DISTINCT oi.order_id
FROM order_items oi
JOIN products p ON p.id = oi.product_id
WHERE p.name IN ('Premium Rice', 'Chana Dal - Vishal', 'Chana Dal - Katta', 'Chana Dal - Regular');

DELETE FROM reversal_references
WHERE dispatch_id IN (SELECT id FROM dispatches WHERE order_id IN (SELECT order_id FROM filler_order_ids))
   OR reversed_dispatch_id IN (SELECT id FROM dispatches WHERE order_id IN (SELECT order_id FROM filler_order_ids));
DELETE FROM dispatch_items WHERE dispatch_id IN (SELECT id FROM dispatches WHERE order_id IN (SELECT order_id FROM filler_order_ids));
DELETE FROM dispatches WHERE order_id IN (SELECT order_id FROM filler_order_ids);
DELETE FROM replacement_records WHERE order_id IN (SELECT order_id FROM filler_order_ids);
DELETE FROM order_status_history WHERE order_id IN (SELECT order_id FROM filler_order_ids);
DELETE FROM audit_events WHERE entity_type = 'ORDER' AND entity_id IN (SELECT order_id FROM filler_order_ids);
DELETE FROM orders WHERE id IN (SELECT order_id FROM filler_order_ids);
DELETE FROM products
WHERE name IN ('Premium Rice', 'Chana Dal - Vishal', 'Chana Dal - Katta', 'Chana Dal - Regular');
