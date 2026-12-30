UPDATE products
SET active = false, deactivated_at = now(), updated_at = now()
WHERE name IN ('Premium Rice', 'Chana Dal - Vishal', 'Chana Dal - Katta', 'Chana Dal - Regular');
