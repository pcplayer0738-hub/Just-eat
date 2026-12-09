-- Just Eat 18: core schema
create extension if not exists pgcrypto;

create type user_role as enum ('customer','restaurant_owner','delivery_partner','admin');
create type verification_status as enum ('pending','approved','rejected');
create type order_status as enum ('placed','accepted','preparing','ready_for_pickup','picked_up','out_for_delivery','delivered','rejected','cancelled');
create type payment_method as enum ('cod','online');
create type payment_status as enum ('pending','paid','failed','refunded');
create type assignment_status as enum ('requested','accepted','arrived_at_restaurant','picked_up','out_for_delivery','delivered','cancelled');
create type discount_type as enum ('percent','flat');

create function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

create function public.distance_km(lat1 float8, lng1 float8, lat2 float8, lng2 float8)
returns float8 language sql immutable as $$
  select 12742 * asin(sqrt(power(sin(radians(lat2-lat1)/2),2) +
    cos(radians(lat1))*cos(radians(lat2))*power(sin(radians(lng2-lng1)/2),2)))
$$;

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null default 'customer',
  full_name text, phone text, avatar_url text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.customers (
  id uuid primary key references public.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  description text, cuisine text, image_url text, address text not null,
  lat float8 not null, lng float8 not null,
  is_open boolean not null default false,
  verification_status verification_status not null default 'pending',
  rating_avg numeric(3,2) not null default 0, rating_count int not null default 0,
  min_order numeric(10,2) not null default 0, delivery_fee numeric(10,2) not null default 30,
  prep_time_min int not null default 25, opening_hours jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.restaurant_staff (
  restaurant_id uuid references public.restaurants(id) on delete cascade,
  user_id uuid references public.users(id) on delete cascade,
  staff_role text not null default 'staff',
  primary key (restaurant_id, user_id)
);
create table public.delivery_partners (
  id uuid primary key references public.users(id) on delete cascade,
  vehicle_type text, vehicle_number text,
  is_online boolean not null default false,
  verification_status verification_status not null default 'pending',
  current_lat float8, current_lng float8, location_updated_at timestamptz,
  rating_avg numeric(3,2) not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.partner_documents (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.delivery_partners(id) on delete cascade,
  doc_type text not null check (doc_type in ('id_proof','driving_license','vehicle_rc','photo')),
  file_path text not null, status verification_status not null default 'pending',
  created_at timestamptz not null default now()
);
-- Private payout details (UPI / bank) for restaurants and delivery partners
create table public.payout_accounts (
  user_id uuid primary key references public.users(id) on delete cascade,
  upi_id text, account_holder text, account_number text, ifsc text, bank_name text,
  updated_at timestamptz not null default now(),
  check (upi_id is not null or account_number is not null)
);
create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  label text not null default 'Home', line1 text not null, line2 text,
  city text not null, pincode text, lat float8 not null, lng float8 not null,
  is_default boolean not null default false, created_at timestamptz not null default now()
);
create table public.food_categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid references public.restaurants(id) on delete cascade, -- null = global category
  name text not null, icon text, sort_order int not null default 0
);
create table public.food_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  category_id uuid references public.food_categories(id) on delete set null,
  name text not null check (char_length(name) between 2 and 120), description text,
  price numeric(10,2) not null check (price > 0), image_url text,
  is_veg boolean not null default true, is_available boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.carts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null unique references public.customers(id) on delete cascade,
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  updated_at timestamptz not null default now()
);
create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  food_item_id uuid not null references public.food_items(id) on delete cascade,
  quantity int not null check (quantity between 1 and 50),
  unique (cart_id, food_item_id)
);
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique, description text,
  type discount_type not null, value numeric(10,2) not null check (value > 0),
  min_order numeric(10,2) not null default 0, max_discount numeric(10,2),
  valid_from timestamptz not null default now(), valid_to timestamptz not null default now() + interval '1 year',
  usage_limit int, used_count int not null default 0, is_active boolean not null default true
);
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id),
  restaurant_id uuid not null references public.restaurants(id),
  coupon_id uuid references public.coupons(id),
  delivery_address jsonb not null, drop_lat float8 not null, drop_lng float8 not null,
  subtotal numeric(10,2) not null, delivery_fee numeric(10,2) not null,
  discount numeric(10,2) not null default 0, total numeric(10,2) not null,
  status order_status not null default 'placed', reject_reason text, notes text,
  placed_at timestamptz not null default now(), accepted_at timestamptz, preparing_at timestamptz,
  ready_at timestamptz, picked_up_at timestamptz, delivered_at timestamptz,
  updated_at timestamptz not null default now()
);
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  food_item_id uuid references public.food_items(id) on delete set null,
  name text not null, price numeric(10,2) not null, quantity int not null check (quantity > 0)
);
create table public.delivery_assignments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  partner_id uuid references public.delivery_partners(id),
  status assignment_status not null default 'requested',
  distance_km numeric(6,2), partner_earning numeric(10,2) not null default 0,
  requested_at timestamptz not null default now(), accepted_at timestamptz,
  arrived_at timestamptz, picked_up_at timestamptz, delivered_at timestamptz,
  updated_at timestamptz not null default now()
);
create table public.delivery_rejections (
  assignment_id uuid references public.delivery_assignments(id) on delete cascade,
  partner_id uuid references public.delivery_partners(id) on delete cascade,
  primary key (assignment_id, partner_id)
);
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  method payment_method not null, status payment_status not null default 'pending',
  amount numeric(10,2) not null, provider text, provider_ref text, failure_reason text,
  created_at timestamptz not null default now(), paid_at timestamptz
);
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  customer_id uuid not null references public.customers(id),
  restaurant_id uuid not null references public.restaurants(id),
  rating int not null check (rating between 1 and 5), comment text,
  created_at timestamptz not null default now()
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null, body text, data jsonb, read_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.favorites (
  customer_id uuid references public.customers(id) on delete cascade,
  restaurant_id uuid references public.restaurants(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (customer_id, restaurant_id)
);

-- indexes
create index on public.restaurants (verification_status, is_open);
create index on public.restaurants (owner_id);
create index on public.food_items (restaurant_id, is_available);
create index on public.food_categories (restaurant_id);
create index on public.addresses (customer_id);
create index on public.cart_items (cart_id);
create index on public.orders (customer_id, placed_at desc);
create index on public.orders (restaurant_id, status, placed_at desc);
create index on public.order_items (order_id);
create index on public.delivery_assignments (partner_id, status);
create index on public.delivery_assignments (status) where partner_id is null;
create index on public.notifications (user_id, created_at desc);
create index on public.reviews (restaurant_id, created_at desc);

-- updated_at triggers
do $$ declare t text; begin
  foreach t in array array['users','restaurants','delivery_partners','food_items','orders','delivery_assignments','payout_accounts','carts'] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t||'_updated', t);
  end loop; end $$;
