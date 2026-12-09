-- Lock everything down, then grant only what each role needs ------------
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.auth_role, public.is_restaurant_member, public.is_active_partner,
  public.partner_can_see_order, public.user_can_see_order to authenticated;
grant select on all tables in schema public to authenticated;

alter table public.users enable row level security;
alter table public.customers enable row level security;
alter table public.restaurants enable row level security;
alter table public.restaurant_staff enable row level security;
alter table public.delivery_partners enable row level security;
alter table public.partner_documents enable row level security;
alter table public.payout_accounts enable row level security;
alter table public.addresses enable row level security;
alter table public.food_categories enable row level security;
alter table public.food_items enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.delivery_assignments enable row level security;
alter table public.delivery_rejections enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.favorites enable row level security;

-- Column-level writes: no one can change role, verification, ratings or money columns
grant update (full_name, phone, avatar_url) on public.users to authenticated;
grant update (name, description, cuisine, image_url, address, lat, lng, is_open, min_order, delivery_fee, prep_time_min, opening_hours) on public.restaurants to authenticated;
grant update (vehicle_type, vehicle_number, is_online, current_lat, current_lng, location_updated_at) on public.delivery_partners to authenticated;
grant insert, update, delete on public.payout_accounts, public.addresses, public.food_items, public.food_categories,
      public.carts, public.cart_items, public.favorites, public.partner_documents to authenticated;
grant insert on public.reviews to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant insert, delete on public.restaurant_staff to authenticated;

-- users: yourself, plus people on your active orders
create policy users_self on public.users for select using (id = auth.uid());
create policy users_related on public.users for select using (
  exists (select 1 from orders o where o.customer_id = users.id and is_restaurant_member(o.restaurant_id))
  or exists (select 1 from delivery_assignments a join orders o on o.id = a.order_id
             where a.partner_id = auth.uid() and o.customer_id = users.id)
  or exists (select 1 from delivery_assignments a join orders o on o.id = a.order_id
             where a.partner_id = users.id and o.customer_id = auth.uid()));
create policy users_update on public.users for update using (id = auth.uid());
create policy customers_self on public.customers for select using (id = auth.uid());

-- restaurants + menu: customers see approved ones, members see their own
create policy rest_read on public.restaurants for select using (verification_status = 'approved' or is_restaurant_member(id));
create policy rest_update on public.restaurants for update using (owner_id = auth.uid());
create policy staff_read on public.restaurant_staff for select using (user_id = auth.uid() or is_restaurant_member(restaurant_id));
create policy staff_write on public.restaurant_staff for insert with check (exists (select 1 from restaurants r where r.id = restaurant_id and r.owner_id = auth.uid()));
create policy staff_del on public.restaurant_staff for delete using (exists (select 1 from restaurants r where r.id = restaurant_id and r.owner_id = auth.uid()));
create policy cat_read on public.food_categories for select using (restaurant_id is null or is_restaurant_member(restaurant_id)
  or exists (select 1 from restaurants r where r.id = restaurant_id and r.verification_status = 'approved'));
create policy cat_write on public.food_categories for all using (restaurant_id is not null and is_restaurant_member(restaurant_id)) with check (restaurant_id is not null and is_restaurant_member(restaurant_id));
create policy food_read on public.food_items for select using (is_restaurant_member(restaurant_id)
  or exists (select 1 from restaurants r where r.id = restaurant_id and r.verification_status = 'approved'));
create policy food_write on public.food_items for all using (is_restaurant_member(restaurant_id)) with check (is_restaurant_member(restaurant_id));

-- delivery partners
create policy dp_self on public.delivery_partners for select using (id = auth.uid());
create policy dp_tracking on public.delivery_partners for select using (exists (
  select 1 from delivery_assignments a join orders o on o.id = a.order_id
  where a.partner_id = delivery_partners.id and o.customer_id = auth.uid()
    and a.status in ('accepted','arrived_at_restaurant','picked_up','out_for_delivery')));
create policy dp_update on public.delivery_partners for update using (id = auth.uid());
create policy docs_own on public.partner_documents for all using (partner_id = auth.uid()) with check (partner_id = auth.uid());
create policy payout_own on public.payout_accounts for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- customer data
create policy addr_own on public.addresses for all using (customer_id = auth.uid()) with check (customer_id = auth.uid());
create policy cart_own on public.carts for all using (customer_id = auth.uid()) with check (customer_id = auth.uid());
create policy cartitem_own on public.cart_items for all
  using (exists (select 1 from carts c where c.id = cart_id and c.customer_id = auth.uid()))
  with check (exists (select 1 from carts c where c.id = cart_id and c.customer_id = auth.uid()));
create policy fav_own on public.favorites for all using (customer_id = auth.uid()) with check (customer_id = auth.uid());
create policy coupons_read on public.coupons for select using (is_active and now() between valid_from and valid_to);

-- orders (read-only for clients; every change goes through the SQL functions)
create policy orders_read on public.orders for select using (
  customer_id = auth.uid() or is_restaurant_member(restaurant_id) or partner_can_see_order(id));
create policy items_read on public.order_items for select using (user_can_see_order(order_id) or partner_can_see_order(order_id));
create policy assign_read on public.delivery_assignments for select using (
  partner_id = auth.uid()
  or (partner_id is null and status = 'requested' and is_active_partner()
      and not exists (select 1 from delivery_rejections r where r.assignment_id = id and r.partner_id = auth.uid()))
  or user_can_see_order(order_id));
create policy pay_read on public.payments for select using (user_can_see_order(order_id));

-- reviews / notifications
create policy rev_read on public.reviews for select using (true);
create policy rev_insert on public.reviews for insert with check (customer_id = auth.uid() and exists (
  select 1 from orders o where o.id = order_id and o.customer_id = auth.uid() and o.status = 'delivered' and o.restaurant_id = reviews.restaurant_id));
create policy notif_own on public.notifications for select using (user_id = auth.uid());
create policy notif_update on public.notifications for update using (user_id = auth.uid());
create policy rej_own on public.delivery_rejections for select using (partner_id = auth.uid());

-- RPC access: signed-in users only
grant execute on function public.register_restaurant, public.place_order, public.update_order_status, public.accept_delivery,
  public.reject_delivery, public.update_delivery_status, public.get_order_tracking, public.get_assignment_details to authenticated;
grant execute on function public.distance_km to authenticated;
