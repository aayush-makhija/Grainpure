DELETE FROM products
WHERE name IN ('Premium Rice', 'Chana Dal - Vishal', 'Chana Dal - Katta', 'Chana Dal - Regular')
  AND NOT EXISTS (
    SELECT 1 FROM order_items WHERE order_items.product_id = products.id
  );
