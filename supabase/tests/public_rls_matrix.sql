-- Matrice CRUD locale. À exécuter avec psql sur la base locale uniquement.
-- Tous les changements sont annulés à la fin.
\set ON_ERROR_STOP on
BEGIN;

INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  '91000000-0000-0000-0000-000000000001',
  'authenticated', 'authenticated', 'local-buyer-matrix@example.test',
  '', now(), '{"provider":"email","providers":["email"]}'::jsonb,
  '{}'::jsonb, now(), now()
) ON CONFLICT (id) DO NOTHING;

SELECT id::text AS buyer_id
FROM auth.users
WHERE email LIKE 'local-buyer-%@example.test'
ORDER BY created_at DESC
LIMIT 1
\gset

UPDATE public.orders
SET customer_user_id=:'buyer_id'
WHERE id='40000000-0000-0000-0000-000000000001';

DELETE FROM public.stores WHERE owner_id=:'buyer_id';

INSERT INTO public.stores (id,owner_id,name,slug,status)
VALUES ('90000000-0000-0000-0000-000000000001',NULL,'Boutique sans propriétaire','matrix-owner-null','active')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (id,store_id,name,slug,price,status)
VALUES ('90000000-0000-0000-0000-000000000009','90000000-0000-0000-0000-000000000001','Produit sans propriétaire','matrix-owner-null-product',1,'published')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.product_images (id,product_id,storage_path,storage_bucket,sort_order)
VALUES (
  '30000000-0000-0000-0000-000000000003',
  '20000000-0000-0000-0000-000000000003',
  'products/20000000-0000-0000-0000-000000000003/matrix.webp',
  'product-covers',
  0
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.product_files (id,product_id,file_name,storage_path,file_size,mime_type)
VALUES
('70000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','A.pdf','products/20000000-0000-0000-0000-000000000001/matrix-a.pdf',4,'application/pdf'),
('70000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000003','B.pdf','products/20000000-0000-0000-0000-000000000003/matrix-b.pdf',4,'application/pdf')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.notifications (id,title,message,type,recipient_id)
VALUES
('80000000-0000-0000-0000-000000000001','Matrice A','A','order','00000000-0000-0000-0000-000000000001'),
('80000000-0000-0000-0000-000000000002','Matrice B','B','order','00000000-0000-0000-0000-000000000002'),
('80000000-0000-0000-0000-000000000003','Matrice acheteur','Buyer','order',:'buyer_id'),
('81000000-0000-0000-0000-000000000001','Suppression A','A','order','00000000-0000-0000-0000-000000000001'),
('81000000-0000-0000-0000-000000000002','Suppression B','B','order','00000000-0000-0000-0000-000000000002'),
('81000000-0000-0000-0000-000000000003','Suppression acheteur','Buyer','order',:'buyer_id')
ON CONFLICT (id) DO NOTHING;

CREATE FUNCTION pg_temp.try_stmt(statement text)
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE affected bigint; error_code text;
BEGIN
  BEGIN
    EXECUTE statement;
    GET DIAGNOSTICS affected = ROW_COUNT;
    RAISE EXCEPTION USING ERRCODE='ZX001';
  EXCEPTION
    WHEN SQLSTATE 'ZX001' THEN
      RETURN 'ok:' || affected;
    WHEN OTHERS THEN
      GET STACKED DIAGNOSTICS error_code = RETURNED_SQLSTATE;
      RETURN 'error:' || error_code;
  END;
EXCEPTION WHEN OTHERS THEN
  GET STACKED DIAGNOSTICS error_code = RETURNED_SQLSTATE;
  RETURN 'error:' || error_code;
END
$$;
GRANT EXECUTE ON FUNCTION pg_temp.try_stmt(text) TO anon, authenticated;

CREATE TEMP TABLE notification_delete_results (
  actor text NOT NULL,
  case_name text NOT NULL,
  outcome text NOT NULL
) ON COMMIT DROP;

CREATE TEMP TABLE matrix_cases (
  operation text NOT NULL,
  entity text NOT NULL,
  statement text NOT NULL
) ON COMMIT DROP;
CREATE TEMP TABLE matrix_results (
  actor text NOT NULL,
  operation text NOT NULL,
  entity text NOT NULL,
  outcome text NOT NULL
) ON COMMIT DROP;

INSERT INTO matrix_cases VALUES
('SELECT','product_images','SELECT id FROM public.product_images'),
('INSERT','product_images',$q$INSERT INTO public.product_images(product_id,storage_path,storage_bucket) SELECT p.id,'matrix/'||gen_random_uuid()||'.png','product-covers-draft' FROM public.products p JOIN public.stores s ON s.id=p.store_id WHERE s.owner_id=auth.uid() LIMIT 1$q$),
('UPDATE','product_images',$q$UPDATE public.product_images SET sort_order=sort_order+1 WHERE id IN ('30000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000003')$q$),
('DELETE','product_images',$q$DELETE FROM public.product_images WHERE id IN ('30000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000003')$q$),
('SELECT','product_files','SELECT id FROM public.product_files'),
('INSERT','product_files',$q$INSERT INTO public.product_files(product_id,file_name,storage_path,file_size,mime_type) SELECT p.id,'matrix.pdf','products/'||p.id||'/'||gen_random_uuid()||'.pdf',4,'application/pdf' FROM public.products p JOIN public.stores s ON s.id=p.store_id WHERE s.owner_id=auth.uid() LIMIT 1$q$),
('UPDATE','product_files',$q$UPDATE public.product_files SET file_name=file_name WHERE id IN ('70000000-0000-0000-0000-000000000001','70000000-0000-0000-0000-000000000002')$q$),
('DELETE','product_files',$q$DELETE FROM public.product_files WHERE id IN ('70000000-0000-0000-0000-000000000001','70000000-0000-0000-0000-000000000002')$q$),
('SELECT','products','SELECT id FROM public.products'),
('INSERT','products',$q$INSERT INTO public.products(store_id,name,slug,price,status) SELECT s.id,'Matrix product','matrix-'||auth.uid()::text,1,'draft' FROM public.stores s WHERE s.owner_id=auth.uid()$q$),
('UPDATE','products',$q$UPDATE public.products SET name=name WHERE id IN ('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000003')$q$),
('DELETE','products',$q$DELETE FROM public.products WHERE id IN ('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000003')$q$),
('SELECT','stores','SELECT id FROM public.stores'),
('INSERT','stores',$q$INSERT INTO public.stores(owner_id,name,slug) VALUES(auth.uid(),'Matrix store','matrix-store-'||auth.uid()::text)$q$),
('UPDATE','stores',$q$UPDATE public.stores SET name=name WHERE owner_id IN ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002')$q$),
('DELETE','stores',$q$DELETE FROM public.stores WHERE owner_id IN ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002')$q$),
('SELECT','orders','SELECT id FROM public.orders'),
('INSERT','orders',$q$INSERT INTO public.orders(order_number,customer_name,customer_phone,shipping_address,total_amount,customer_user_id) VALUES('MATRIX-'||gen_random_uuid(),'Test','000','Test',1,auth.uid())$q$),
('UPDATE','orders',$q$UPDATE public.orders SET notes=notes WHERE id='40000000-0000-0000-0000-000000000001'$q$),
('DELETE','orders',$q$DELETE FROM public.orders WHERE id='40000000-0000-0000-0000-000000000001'$q$),
('SELECT','order_items','SELECT id FROM public.order_items'),
('INSERT','order_items',$q$INSERT INTO public.order_items(order_id,product_id,product_name,unit_price,quantity,store_id) VALUES('40000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','Matrix',1,1,(SELECT id FROM public.stores WHERE owner_id=auth.uid()))$q$),
('UPDATE','order_items',$q$UPDATE public.order_items SET quantity=quantity WHERE order_id='40000000-0000-0000-0000-000000000001'$q$),
('DELETE','order_items',$q$DELETE FROM public.order_items WHERE order_id='40000000-0000-0000-0000-000000000001'$q$),
('SELECT','store_orders','SELECT id FROM public.store_orders'),
('INSERT','store_orders',$q$INSERT INTO public.store_orders(order_id,store_id,subtotal) VALUES('40000000-0000-0000-0000-000000000001',(SELECT id FROM public.stores WHERE owner_id=auth.uid()),1)$q$),
('UPDATE','store_orders',$q$UPDATE public.store_orders SET order_status=order_status WHERE order_id='40000000-0000-0000-0000-000000000001'$q$),
('DELETE','store_orders',$q$DELETE FROM public.store_orders WHERE order_id='40000000-0000-0000-0000-000000000001'$q$),
('SELECT','store_settings','SELECT id FROM public.store_settings'),
('INSERT','store_settings',$q$INSERT INTO public.store_settings(store_id) SELECT id FROM public.stores WHERE owner_id=auth.uid() ON CONFLICT(store_id) DO NOTHING$q$),
('UPDATE','store_settings',$q$UPDATE public.store_settings SET country=country WHERE store_id IN (SELECT id FROM public.stores WHERE owner_id IN ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002'))$q$),
('DELETE','store_settings',$q$DELETE FROM public.store_settings WHERE store_id IN (SELECT id FROM public.stores WHERE owner_id IN ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002'))$q$),
('SELECT','notifications','SELECT id FROM public.notifications'),
('INSERT','notifications',$q$INSERT INTO public.notifications(title,message,recipient_id) VALUES('Matrix','Test',auth.uid())$q$),
('UPDATE','notifications',$q$UPDATE public.notifications SET is_read=is_read WHERE recipient_id IN ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003')$q$),
('DELETE','notifications',$q$DELETE FROM public.notifications WHERE recipient_id IN ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003')$q$);
GRANT SELECT ON matrix_cases TO anon, authenticated;
GRANT SELECT, INSERT ON matrix_results TO anon, authenticated;
GRANT INSERT ON notification_delete_results TO anon, authenticated;

\echo 'CRUD matrix: anonymous'
SET LOCAL ROLE anon;
SET LOCAL request.jwt.claims='{"role":"anon"}';
INSERT INTO notification_delete_results
VALUES ('anon','recipient notification',pg_temp.try_stmt($q$DELETE FROM public.notifications WHERE id='81000000-0000-0000-0000-000000000001'$q$));
INSERT INTO matrix_results SELECT 'anon',operation,entity,pg_temp.try_stmt(statement) FROM matrix_cases;
SELECT operation,entity,outcome FROM matrix_results WHERE actor='anon'
ORDER BY CASE operation WHEN 'SELECT' THEN 1 WHEN 'INSERT' THEN 2 WHEN 'UPDATE' THEN 3 ELSE 4 END,entity;
SELECT 'anon sees inactive store product' AS case_name,pg_temp.try_stmt($q$SELECT id FROM public.products WHERE id='20000000-0000-0000-0000-000000000003'$q$) AS outcome;
SELECT 'anon sees published product with owner_id NULL' AS case_name,pg_temp.try_stmt($q$SELECT id FROM public.products WHERE id='90000000-0000-0000-0000-000000000009'$q$) AS outcome;
RESET ROLE;

\echo 'CRUD matrix: merchant A'
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims='{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000001","aal":"aal2"}';
INSERT INTO notification_delete_results VALUES
  ('merchant_a','own notification',pg_temp.try_stmt($q$DELETE FROM public.notifications WHERE id='81000000-0000-0000-0000-000000000001'$q$)),
  ('merchant_a','other merchant notification',pg_temp.try_stmt($q$DELETE FROM public.notifications WHERE id='81000000-0000-0000-0000-000000000002'$q$));
INSERT INTO matrix_results SELECT 'merchant_a',operation,entity,pg_temp.try_stmt(statement) FROM matrix_cases;
SELECT operation,entity,outcome FROM matrix_results WHERE actor='merchant_a'
ORDER BY CASE operation WHEN 'SELECT' THEN 1 WHEN 'INSERT' THEN 2 WHEN 'UPDATE' THEN 3 ELSE 4 END,entity;
SELECT 'merchant A cannot update owner_id NULL product' AS case_name,
  pg_temp.try_stmt($q$UPDATE public.products SET name=name WHERE id='90000000-0000-0000-0000-000000000009'$q$) AS outcome;
SELECT 'merchant A cannot delete owner_id NULL product' AS case_name,
  pg_temp.try_stmt($q$DELETE FROM public.products WHERE id='90000000-0000-0000-0000-000000000009'$q$) AS outcome;
SELECT 'merchant A cannot attach image to owner_id NULL product' AS case_name,
  pg_temp.try_stmt($q$INSERT INTO public.product_images(product_id,storage_path) VALUES('90000000-0000-0000-0000-000000000009','owner-null/forbidden.png')$q$) AS outcome;
RESET ROLE;

\echo 'CRUD matrix: merchant B'
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims='{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000002","aal":"aal2"}';
INSERT INTO notification_delete_results VALUES
  ('merchant_b','own notification',pg_temp.try_stmt($q$DELETE FROM public.notifications WHERE id='81000000-0000-0000-0000-000000000002'$q$)),
  ('merchant_b','other merchant notification',pg_temp.try_stmt($q$DELETE FROM public.notifications WHERE id='81000000-0000-0000-0000-000000000001'$q$));
INSERT INTO matrix_results SELECT 'merchant_b',operation,entity,pg_temp.try_stmt(statement) FROM matrix_cases;
SELECT operation,entity,outcome FROM matrix_results WHERE actor='merchant_b'
ORDER BY CASE operation WHEN 'SELECT' THEN 1 WHEN 'INSERT' THEN 2 WHEN 'UPDATE' THEN 3 ELSE 4 END,entity;
RESET ROLE;

\echo 'CRUD matrix: buyer'
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',json_build_object('role','authenticated','sub',:'buyer_id','aal','aal2')::text,true);
INSERT INTO matrix_results SELECT 'buyer',operation,entity,pg_temp.try_stmt(statement) FROM matrix_cases;
SELECT operation,entity,outcome FROM matrix_results WHERE actor='buyer'
ORDER BY CASE operation WHEN 'SELECT' THEN 1 WHEN 'INSERT' THEN 2 WHEN 'UPDATE' THEN 3 ELSE 4 END,entity;
RESET ROLE;

\echo 'TRUNCATE must be denied'
SET LOCAL ROLE anon;
SELECT pg_temp.try_stmt('TRUNCATE public.products') AS anon_truncate;
RESET ROLE;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims='{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000001","aal":"aal2"}';
SELECT pg_temp.try_stmt('TRUNCATE public.products') AS authenticated_truncate;
RESET ROLE;

\echo 'Nonnegative and status checks must reject invalid values'
SELECT pg_temp.try_stmt($q$INSERT INTO public.products(store_id,name,slug,price,status) VALUES((SELECT id FROM public.stores LIMIT 1),'Negative','matrix-negative-'||gen_random_uuid(),-1,'draft')$q$) AS negative_price;
SELECT pg_temp.try_stmt($q$INSERT INTO public.products(store_id,name,slug,price,status) VALUES((SELECT id FROM public.stores LIMIT 1),'Bad status','matrix-status-'||gen_random_uuid(),1,'invalid')$q$) AS invalid_product_status;
SELECT pg_temp.try_stmt($q$INSERT INTO public.orders(order_number,customer_name,customer_phone,shipping_address,total_amount,payment_status) VALUES('MATRIX-'||gen_random_uuid(),'Test','000','Test',1,'invalid')$q$) AS invalid_payment_status;
SELECT pg_temp.try_stmt($q$INSERT INTO public.orders(order_number,customer_name,customer_phone,shipping_address,total_amount,order_status) VALUES('MATRIX-'||gen_random_uuid(),'Test','000','Test',1,'invalid')$q$) AS invalid_order_status;
SELECT pg_temp.try_stmt($q$INSERT INTO public.store_orders(order_id,store_id,order_status) VALUES('40000000-0000-0000-0000-000000000001',(SELECT id FROM public.stores LIMIT 1),'invalid')$q$) AS invalid_store_order_status;
SELECT pg_temp.try_stmt($q$INSERT INTO public.stores(owner_id,name,slug,status) VALUES(NULL,'Bad status','matrix-store-status-'||gen_random_uuid(),'invalid')$q$) AS invalid_store_status;
SELECT pg_temp.try_stmt($q$INSERT INTO public.orders(order_number,customer_name,customer_phone,shipping_address,total_amount) VALUES('MATRIX-'||gen_random_uuid(),'Test','000','Test',-1)$q$) AS negative_total;
SELECT pg_temp.try_stmt($q$INSERT INTO public.products(store_id,name,slug,price,compare_price,status) VALUES((SELECT id FROM public.stores LIMIT 1),'Negative compare','matrix-compare-'||gen_random_uuid(),1,-1,'draft')$q$) AS negative_compare_price;
SELECT pg_temp.try_stmt($q$INSERT INTO public.order_items(order_id,product_name,unit_price,quantity) VALUES('40000000-0000-0000-0000-000000000001','Negative item',-1,1)$q$) AS negative_unit_price;
SELECT pg_temp.try_stmt($q$INSERT INTO public.product_files(product_id,file_name,storage_path,file_size) VALUES('20000000-0000-0000-0000-000000000001','Negative size','negative-size-'||gen_random_uuid(),-1)$q$) AS negative_file_size;
SELECT pg_temp.try_stmt($q$INSERT INTO public.product_images(product_id,storage_path,storage_bucket) VALUES('20000000-0000-0000-0000-000000000001','wrong-bucket/'||gen_random_uuid(),'avatars')$q$) AS invalid_image_bucket;
SELECT pg_temp.try_stmt($q$INSERT INTO public.product_images(product_id,storage_path) VALUES('99999999-0000-0000-0000-000000000001','missing/product.png')$q$) AS image_missing_product_fk;
SELECT conname,convalidated FROM pg_constraint WHERE conname IN ('notifications_recipient_id_fkey','order_items_store_id_fkey','orders_customer_user_id_fkey','products_store_id_fkey') ORDER BY conname;

DO $$
DECLARE actor_name text; bad_count integer;
BEGIN
  IF EXISTS (
    SELECT 1 FROM matrix_results
    WHERE actor='anon' AND operation<>'SELECT' AND outcome<>'error:42501'
  ) THEN RAISE EXCEPTION 'anonymous DML was not denied on every tested table'; END IF;
  IF EXISTS (
    SELECT 1 FROM matrix_results
    WHERE actor='anon' AND operation='SELECT'
      AND ((entity IN ('product_images','products','stores') AND outcome NOT LIKE 'ok:%')
        OR (entity NOT IN ('product_images','products','stores') AND outcome<>'error:42501'))
  ) THEN RAISE EXCEPTION 'anonymous SELECT matrix differs from expected grants'; END IF;

  FOREACH actor_name IN ARRAY ARRAY['merchant_a','merchant_b'] LOOP
    IF EXISTS (SELECT 1 FROM matrix_results WHERE actor=actor_name AND operation='SELECT' AND outcome NOT LIKE 'ok:%') THEN
      RAISE EXCEPTION '% SELECT did not complete', actor_name;
    END IF;
    IF EXISTS (
      SELECT 1 FROM matrix_results
      WHERE actor=actor_name AND operation='INSERT'
        AND ((entity IN ('product_images','product_files','products') AND outcome<>'ok:1')
          OR (entity='store_settings' AND outcome<>'ok:0')
          OR (entity='stores' AND outcome<>'error:23505')
          OR (entity IN ('notifications','order_items','orders','store_orders') AND outcome<>'error:42501'))
    ) THEN RAISE EXCEPTION '% INSERT matrix differs from expected RLS/grants', actor_name; END IF;
    IF EXISTS (
      SELECT 1 FROM matrix_results
      WHERE actor=actor_name AND operation='UPDATE'
        AND ((entity IN ('orders','order_items') AND outcome<>'ok:0')
          OR (entity IN ('notifications','product_files','product_images','products','store_orders','store_settings','stores')
              AND outcome NOT LIKE 'ok:%'))
    ) THEN RAISE EXCEPTION '% UPDATE matrix differs from expected RLS', actor_name; END IF;
    IF EXISTS (
      SELECT 1 FROM matrix_results
      WHERE actor=actor_name AND operation='DELETE'
        AND ((entity IN ('product_files','product_images','products') AND outcome NOT LIKE 'ok:%')
          OR (entity='notifications' AND outcome !~ '^ok:[1-9][0-9]*$')
          OR (entity IN ('order_items','orders','store_orders','store_settings','stores') AND outcome<>'ok:0'))
    ) THEN RAISE EXCEPTION '% DELETE matrix differs from expected RLS', actor_name; END IF;
  END LOOP;

  IF EXISTS (
    SELECT 1 FROM matrix_results
    WHERE actor='buyer' AND (
      (operation='SELECT' AND outcome NOT LIKE 'ok:%')
      OR (operation='INSERT' AND entity IN ('products','product_images','product_files','store_settings') AND outcome<>'ok:0')
      OR (operation='INSERT' AND entity='stores' AND outcome<>'ok:1')
      OR (operation='INSERT' AND entity IN ('notifications','orders','order_items','store_orders') AND outcome<>'error:42501')
      OR (operation IN ('UPDATE','DELETE') AND outcome<>'ok:0')
    )
  ) THEN RAISE EXCEPTION 'buyer matrix differs from expected customer/owner scope'; END IF;

  IF EXISTS (
    SELECT 1 FROM notification_delete_results
    WHERE (actor IN ('merchant_a','merchant_b') AND case_name='own notification' AND outcome<>'ok:1')
       OR (actor IN ('merchant_a','merchant_b') AND case_name='other merchant notification' AND outcome<>'ok:0')
       OR (actor='anon' AND outcome<>'error:42501')
  ) THEN RAISE EXCEPTION 'notification delete role matrix differs from expected recipient scope'; END IF;

  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname IN
    ('notifications_recipient_id_fkey','order_items_store_id_fkey','orders_customer_user_id_fkey','products_store_id_fkey')
    AND NOT convalidated) THEN RAISE EXCEPTION 'one or more required FK constraints are not validated'; END IF;
END $$;

ROLLBACK;
