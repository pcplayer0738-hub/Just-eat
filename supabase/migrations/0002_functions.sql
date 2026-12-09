-- Helpers -------------------------------------------------------------
create function public.auth_role() returns user_role
language sql stable security definer set search_path = public as $$
  select role from public.users where id = auth.uid() $$;

create function public.is_restaurant_member(rid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from restaurants r where r.id = rid and r.owner_id = auth.uid())
      or exists (select 1 from restaurant_staff s where s.restaurant_id = rid and s.user_id = auth.uid()) $$;

create function public.is_active_partner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from delivery_partners p
    where p.id = auth.uid() and p.is_online and p.verification_status = 'approved') $$;

-- Policy helpers run as the owner so policies never recurse into each other
create function public.partner_can_see_order(oid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from delivery_assignments a where a.order_id = oid and (a.partner_id = auth.uid()
    or (a.partner_id is null and a.status = 'requested' and is_active_partner()))) $$;
create function public.user_can_see_order(oid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from orders o where o.id = oid and (o.customer_id = auth.uid() or is_restaurant_member(o.restaurant_id))) $$;

-- Signup: roles come from signup metadata but 'admin' can never be self-assigned
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r user_role;
begin
  r := (case new.raw_user_meta_data->>'role'
          when 'restaurant_owner' then 'restaurant_owner'
          when 'delivery_partner' then 'delivery_partner'
          else 'customer' end)::user_role;
  insert into users (id, role, full_name, phone)
    values (new.id, r, new.raw_user_meta_data->>'full_name', coalesce(new.phone, new.raw_user_meta_data->>'phone'));
  if r = 'customer' then insert into customers (id) values (new.id);
  elsif r = 'delivery_partner' then insert into delivery_partners (id) values (new.id); end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.notify(p_user uuid, p_title text, p_body text, p_data jsonb default null) returns void
language sql security definer set search_path = public as $$
  insert into notifications (user_id, title, body, data) values (p_user, p_title, p_body, p_data) $$;
revoke execute on function public.notify from public, anon, authenticated;

-- Restaurant registration (stays 'pending' until an admin approves it) --
create function public.register_restaurant(p_name text, p_cuisine text, p_address text, p_lat float8, p_lng float8, p_description text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  if auth_role() <> 'restaurant_owner' then raise exception 'only restaurant accounts can register a restaurant'; end if;
  insert into restaurants (owner_id, name, cuisine, address, lat, lng, description)
    values (auth.uid(), p_name, p_cuisine, p_address, p_lat, p_lng, p_description) returning id into rid;
  return rid;
end $$;

-- Place order: prices are always computed on the server from the cart --
create function public.place_order(p_restaurant_id uuid, p_address_id uuid, p_payment_method payment_method,
                                   p_coupon_code text default null, p_notes text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); v_r restaurants%rowtype; v_a addresses%rowtype; v_c coupons%rowtype;
  v_cart uuid; v_sub numeric(10,2); v_disc numeric(10,2) := 0; v_oid uuid;
begin
  if v_uid is null or auth_role() <> 'customer' then raise exception 'not allowed'; end if;
  select * into v_r from restaurants where id = p_restaurant_id and verification_status = 'approved' and is_open;
  if not found then raise exception 'restaurant is not accepting orders'; end if;
  select * into v_a from addresses where id = p_address_id and customer_id = v_uid;
  if not found then raise exception 'invalid delivery address'; end if;
  select id into v_cart from carts where customer_id = v_uid and restaurant_id = p_restaurant_id;
  if v_cart is null then raise exception 'cart is empty'; end if;
  if exists (select 1 from cart_items ci join food_items fi on fi.id = ci.food_item_id
             where ci.cart_id = v_cart and (not fi.is_available or fi.restaurant_id <> p_restaurant_id)) then
    raise exception 'some items are unavailable'; end if;
  select coalesce(sum(fi.price * ci.quantity), 0) into v_sub
    from cart_items ci join food_items fi on fi.id = ci.food_item_id where ci.cart_id = v_cart;
  if v_sub <= 0 then raise exception 'cart is empty'; end if;
  if v_sub < v_r.min_order then raise exception 'minimum order is %', v_r.min_order; end if;
  if p_coupon_code is not null and p_coupon_code <> '' then
    select * into v_c from coupons where upper(code) = upper(p_coupon_code) and is_active
      and now() between valid_from and valid_to and (usage_limit is null or used_count < usage_limit);
    if not found then raise exception 'invalid or expired coupon'; end if;
    if v_sub < v_c.min_order then raise exception 'coupon needs a minimum order of %', v_c.min_order; end if;
    v_disc := case v_c.type when 'percent' then least(round(v_sub * v_c.value / 100, 2), coalesce(v_c.max_discount, v_sub))
                            else least(v_c.value, v_sub) end;
    update coupons set used_count = used_count + 1 where id = v_c.id;
  end if;
  insert into orders (customer_id, restaurant_id, coupon_id, delivery_address, drop_lat, drop_lng,
                      subtotal, delivery_fee, discount, total, notes)
    values (v_uid, p_restaurant_id, v_c.id, to_jsonb(v_a), v_a.lat, v_a.lng,
            v_sub, v_r.delivery_fee, v_disc, v_sub - v_disc + v_r.delivery_fee, p_notes)
    returning id into v_oid;
  insert into order_items (order_id, food_item_id, name, price, quantity)
    select v_oid, fi.id, fi.name, fi.price, ci.quantity
    from cart_items ci join food_items fi on fi.id = ci.food_item_id where ci.cart_id = v_cart;
  insert into payments (order_id, method, status, amount, provider)
    values (v_oid, p_payment_method, 'pending', v_sub - v_disc + v_r.delivery_fee,
            case p_payment_method when 'online' then 'razorpay' else null end);
  delete from cart_items where cart_id = v_cart;
  delete from carts where id = v_cart;
  perform notify(u, 'New order', 'A new order is waiting for you', jsonb_build_object('order_id', v_oid))
    from (select v_r.owner_id as u union select user_id from restaurant_staff where restaurant_id = v_r.id) x;
  return v_oid;
end $$;

-- Order status machine (restaurant + customer cancel) ------------------
create function public.update_order_status(p_order_id uuid, p_status order_status, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare o orders%rowtype;
begin
  select * into o from orders where id = p_order_id for update;
  if not found then raise exception 'order not found'; end if;
  if is_restaurant_member(o.restaurant_id) then
    if not ((o.status = 'placed' and p_status in ('accepted','rejected'))
         or (o.status = 'accepted' and p_status = 'preparing')
         or (o.status = 'preparing' and p_status = 'ready_for_pickup')) then
      raise exception 'invalid transition % -> %', o.status, p_status; end if;
  elsif o.customer_id = auth.uid() then
    if not (o.status = 'placed' and p_status = 'cancelled') then
      raise exception 'order can only be cancelled before the restaurant accepts it'; end if;
  else raise exception 'not allowed'; end if;
  update orders set status = p_status,
    reject_reason = case when p_status in ('rejected','cancelled') then p_reason end where id = p_order_id;
end $$;

create function public.on_order_status_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare r restaurants%rowtype; km numeric;
begin
  new.accepted_at  := case when new.status = 'accepted' then now() else new.accepted_at end;
  new.preparing_at := case when new.status = 'preparing' then now() else new.preparing_at end;
  new.ready_at     := case when new.status = 'ready_for_pickup' then now() else new.ready_at end;
  new.picked_up_at := case when new.status = 'picked_up' then now() else new.picked_up_at end;
  new.delivered_at := case when new.status = 'delivered' then now() else new.delivered_at end;
  return new;
end $$;
create trigger orders_status_ts before update of status on public.orders
  for each row when (old.status is distinct from new.status) execute function public.on_order_status_change();

create function public.after_order_status_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare r restaurants%rowtype; km numeric;
begin
  perform notify(new.customer_id, 'Order update',
    case new.status when 'accepted' then 'Restaurant accepted your order'
      when 'preparing' then 'Your food is being prepared' when 'ready_for_pickup' then 'Your order is ready for pickup'
      when 'picked_up' then 'Your order was picked up' when 'out_for_delivery' then 'Your order is out for delivery'
      when 'delivered' then 'Delivered. Enjoy your meal!' when 'rejected' then 'Sorry, the restaurant could not accept your order'
      else 'Order cancelled' end, jsonb_build_object('order_id', new.id, 'status', new.status));
  if new.status = 'ready_for_pickup' then
    select * into r from restaurants where id = new.restaurant_id;
    km := round(distance_km(r.lat, r.lng, new.drop_lat, new.drop_lng)::numeric, 2);
    insert into delivery_assignments (order_id, distance_km, partner_earning)
      values (new.id, km, greatest(20, round(km * 8, 2))) on conflict (order_id) do nothing;
  elsif new.status in ('rejected','cancelled') then
    update payments set status = 'failed', failure_reason = 'order_' || new.status where order_id = new.id and status = 'pending';
  end if;
  return null;
end $$;
create trigger orders_after_status after update of status on public.orders
  for each row when (old.status is distinct from new.status) execute function public.after_order_status_change();

-- Delivery partner actions ------------------------------------------
create function public.accept_delivery(p_assignment_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_active_partner() then raise exception 'go online (and be verified) to accept deliveries'; end if;
  if exists (select 1 from delivery_assignments where partner_id = auth.uid()
             and status in ('accepted','arrived_at_restaurant','picked_up','out_for_delivery')) then
    raise exception 'finish your current delivery first'; end if;
  update delivery_assignments set partner_id = auth.uid(), status = 'accepted', accepted_at = now()
    where id = p_assignment_id and partner_id is null and status = 'requested'
      and not exists (select 1 from delivery_rejections r where r.assignment_id = p_assignment_id and r.partner_id = auth.uid());
  if not found then raise exception 'this request is no longer available'; end if;
  perform notify(o.customer_id, 'Delivery partner assigned', 'A partner is heading to the restaurant', jsonb_build_object('order_id', o.id))
    from orders o join delivery_assignments a on a.order_id = o.id where a.id = p_assignment_id;
end $$;

create function public.reject_delivery(p_assignment_id uuid) returns void
language sql security definer set search_path = public as $$
  insert into delivery_rejections (assignment_id, partner_id)
  select p_assignment_id, auth.uid() where is_active_partner() on conflict do nothing $$;

create function public.update_delivery_status(p_assignment_id uuid, p_status assignment_status) returns void
language plpgsql security definer set search_path = public as $$
declare a delivery_assignments%rowtype;
begin
  select * into a from delivery_assignments where id = p_assignment_id and partner_id = auth.uid() for update;
  if not found then raise exception 'not your delivery'; end if;
  if not ((a.status = 'accepted' and p_status = 'arrived_at_restaurant')
       or (a.status = 'arrived_at_restaurant' and p_status = 'picked_up')
       or (a.status = 'picked_up' and p_status = 'out_for_delivery')
       or (a.status = 'out_for_delivery' and p_status = 'delivered')) then
    raise exception 'invalid transition % -> %', a.status, p_status; end if;
  update delivery_assignments set status = p_status,
    arrived_at   = case when p_status = 'arrived_at_restaurant' then now() else arrived_at end,
    picked_up_at = case when p_status = 'picked_up' then now() else picked_up_at end,
    delivered_at = case when p_status = 'delivered' then now() else delivered_at end
  where id = a.id;
  if p_status in ('picked_up','out_for_delivery','delivered') then
    update orders set status = p_status::text::order_status where id = a.order_id;
  end if;
  -- Cash on delivery is settled when the partner confirms delivery. Online payments are only ever settled by the payment webhook.
  if p_status = 'delivered' then
    update payments set status = 'paid', paid_at = now() where order_id = a.order_id and method = 'cod' and status = 'pending';
  end if;
end $$;

-- Read helpers ------------------------------------------------------
create function public.get_order_tracking(p_order_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare o orders%rowtype; r restaurants%rowtype; a delivery_assignments%rowtype; p delivery_partners%rowtype; u users%rowtype; km float8;
begin
  select * into o from orders where id = p_order_id and customer_id = auth.uid();
  if not found then raise exception 'order not found'; end if;
  select * into r from restaurants where id = o.restaurant_id;
  select * into a from delivery_assignments where order_id = o.id;
  if a.partner_id is not null then
    select * into p from delivery_partners where id = a.partner_id;
    select * into u from users where id = a.partner_id;
    km := distance_km(coalesce(p.current_lat, r.lat), coalesce(p.current_lng, r.lng), o.drop_lat, o.drop_lng);
  end if;
  return jsonb_build_object('order_status', o.status, 'assignment_status', a.status,
    'restaurant', jsonb_build_object('name', r.name, 'lat', r.lat, 'lng', r.lng),
    'drop', jsonb_build_object('lat', o.drop_lat, 'lng', o.drop_lng),
    'partner', case when a.partner_id is null then null else jsonb_build_object(
        'name', u.full_name, 'phone', u.phone, 'vehicle', p.vehicle_type, 'vehicle_number', p.vehicle_number,
        'lat', p.current_lat, 'lng', p.current_lng) end,
    'eta_min', case when km is null then null else ceil(km / 25 * 60) + 3 end);
end $$;

create function public.get_assignment_details(p_assignment_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a delivery_assignments%rowtype; o orders%rowtype; r restaurants%rowtype; c users%rowtype; mine boolean;
begin
  select * into a from delivery_assignments where id = p_assignment_id;
  mine := a.partner_id = auth.uid();
  if not (mine or (a.partner_id is null and is_active_partner())) then raise exception 'not allowed'; end if;
  select * into o from orders where id = a.order_id;
  select * into r from restaurants where id = o.restaurant_id;
  select * into c from users where id = o.customer_id;
  return jsonb_build_object('assignment_id', a.id, 'status', a.status, 'order_id', o.id, 'payment_total', o.total,
    'distance_km', a.distance_km, 'earning', a.partner_earning, 'payment_method', (select method from payments where order_id = o.id),
    'restaurant', jsonb_build_object('name', r.name, 'address', r.address, 'lat', r.lat, 'lng', r.lng),
    'drop', jsonb_build_object('lat', o.drop_lat, 'lng', o.drop_lng, 'address', case when mine then o.delivery_address else null end),
    'customer', case when mine then jsonb_build_object('name', c.full_name, 'phone', c.phone) else null end);
end $$;

-- Ratings ------------------------------------------------------------
create function public.after_review() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update restaurants r set rating_count = s.n, rating_avg = s.a
  from (select count(*) n, round(avg(rating), 2) a from reviews where restaurant_id = new.restaurant_id) s
  where r.id = new.restaurant_id;
  return null;
end $$;
create trigger reviews_after after insert on public.reviews for each row execute function public.after_review();

-- Earnings views (RLS of the caller applies) ----------------------------
create view public.v_restaurant_daily_earnings with (security_invoker = true) as
  select restaurant_id, delivered_at::date as day, count(*) as orders, sum(subtotal) as revenue
  from orders where status = 'delivered' group by 1, 2;
create view public.v_partner_daily_earnings with (security_invoker = true) as
  select partner_id, delivered_at::date as day, count(*) as deliveries, sum(partner_earning) as earnings
  from delivery_assignments where status = 'delivered' group by 1, 2;
