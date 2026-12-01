-- Données exclusivement fictives pour les tests locaux.

INSERT INTO storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
VALUES
('product-covers','product-covers',true,3145728,ARRAY['image/jpeg','image/png','image/webp','image/gif']),
('product-covers-draft','product-covers-draft',false,3145728,ARRAY['image/jpeg','image/png','image/webp','image/gif']),
('product-files','product-files',false,52428800,ARRAY['application/pdf','application/zip','application/x-zip-compressed','application/epub+zip','audio/mpeg','video/mp4']),
('avatars','avatars',true,2097152,ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE SET public=EXCLUDED.public,file_size_limit=EXCLUDED.file_size_limit,allowed_mime_types=EXCLUDED.allowed_mime_types;

INSERT INTO auth.users (id,email,encrypted_password,aud,role,email_confirmed_at,created_at,updated_at,raw_app_meta_data,raw_user_meta_data)
VALUES
('00000000-0000-0000-0000-000000000001','merchant-a@example.test','', 'authenticated','authenticated',now(),now(),now(),'{"provider":"email","providers":["email"]}','{"first_name":"Marchand","last_name":"A"}'),
('00000000-0000-0000-0000-000000000002','merchant-b@example.test','', 'authenticated','authenticated',now(),now(),now(),'{"provider":"email","providers":["email"]}','{"first_name":"Marchand","last_name":"B"}')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.stores (owner_id,name,slug,status,country,currency,language,timezone)
VALUES
('00000000-0000-0000-0000-000000000001','Boutique fictive A','boutique-fictive-a','active','Togo','XOF','French','Africa/Lome'),
('00000000-0000-0000-0000-000000000002','Boutique fictive B','boutique-fictive-b','inactive','Togo','XOF','French','Africa/Lome')
ON CONFLICT (owner_id) DO UPDATE SET
  name=EXCLUDED.name,
  slug=EXCLUDED.slug,
  status=EXCLUDED.status,
  country=EXCLUDED.country,
  currency=EXCLUDED.currency,
  language=EXCLUDED.language,
  timezone=EXCLUDED.timezone;

INSERT INTO public.store_settings (store_id,template,primary_color,accent_color,country_code,dial_code)
VALUES
((SELECT id FROM public.stores WHERE owner_id='00000000-0000-0000-0000-000000000001'),'general','#4F46E5','#111827','TG','+228'),
((SELECT id FROM public.stores WHERE owner_id='00000000-0000-0000-0000-000000000002'),'fashion','#4F46E5','#111827','TG','+228')
ON CONFLICT (store_id) DO NOTHING;

INSERT INTO public.products (id,store_id,name,slug,description,price,status)
VALUES
('20000000-0000-0000-0000-000000000001',(SELECT id FROM public.stores WHERE owner_id='00000000-0000-0000-0000-000000000001'),'Produit publié fictif','produit-publie-fictif','Produit local de test',1500,'published'),
('20000000-0000-0000-0000-000000000002',(SELECT id FROM public.stores WHERE owner_id='00000000-0000-0000-0000-000000000001'),'Produit brouillon fictif','produit-brouillon-fictif','Brouillon local de test',2200,'draft'),
('20000000-0000-0000-0000-000000000003',(SELECT id FROM public.stores WHERE owner_id='00000000-0000-0000-0000-000000000002'),'Produit boutique inactive','produit-boutique-inactive','Produit local de test',3000,'published')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.product_images (id,product_id,storage_path,storage_bucket,sort_order)
VALUES
('30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','products/20000000-0000-0000-0000-000000000001/public.webp','product-covers',0),
('30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002','products/20000000-0000-0000-0000-000000000002/draft.webp','product-covers-draft',0)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.orders (id,order_number,customer_name,customer_phone,shipping_address,city,total_amount,currency,payment_status,order_status)
VALUES
('40000000-0000-0000-0000-000000000001','TEST-0001','Acheteur fictif','+22800000000','Adresse fictive','Lomé',1500,'XOF','pending','pending')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.order_items (order_id,product_id,product_name,unit_price,quantity,store_id)
VALUES
('40000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','Produit publié fictif',1500,1,(SELECT id FROM public.stores WHERE owner_id='00000000-0000-0000-0000-000000000001'))
ON CONFLICT DO NOTHING;

INSERT INTO public.store_orders (order_id,store_id,subtotal,currency,order_status)
VALUES
('40000000-0000-0000-0000-000000000001',(SELECT id FROM public.stores WHERE owner_id='00000000-0000-0000-0000-000000000001'),1500,'XOF','pending')
ON CONFLICT DO NOTHING;
