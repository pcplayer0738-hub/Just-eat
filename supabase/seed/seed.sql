-- Global categories and demo coupons (safe to run repeatedly)
insert into public.food_categories (restaurant_id, name, icon, sort_order) values
  (null,'Burgers','🍔',1),(null,'Pizza','🍕',2),(null,'Biryani','🍛',3),(null,'Chicken','🍗',4),
  (null,'Healthy','🥗',5),(null,'Desserts','🍰',6),(null,'Drinks','🥤',7) on conflict do nothing;
insert into public.coupons (code, description, type, value, min_order, max_discount) values
  ('WELCOME50','Flat ₹50 off your order','flat',50,199,null),
  ('JUST18','18% off, up to ₹100','percent',18,249,100) on conflict (code) do nothing;

-- Demo menu: sign up a restaurant account in the Restaurant app, approve it
-- (update restaurants set verification_status='approved', is_open=true where id='...'),
-- then run:  select public.seed_demo_menu('<restaurant_id>');
create or replace function public.seed_demo_menu(rid uuid) returns void language sql as $$
  insert into public.food_items (restaurant_id, name, description, price, is_veg) values
    (rid,'Classic Ember Burger','Grilled patty, cheddar, lettuce, tomato',189,false),
    (rid,'Garden Veggie Burger','Crispy veg patty with house sauce',149,true),
    (rid,'Peri Peri Fries','Crispy fries with peri peri seasoning',99,true),
    (rid,'Chocolate Brownie','Warm brownie with fudge',119,true),
    (rid,'Cold Coffee','Iced coffee with ice cream',99,true);
$$;
