-- Love Menu (专属私房小馆) · Supabase Cloud Database & Storage Schema
-- Usage: Open Supabase Dashboard -> SQL Editor -> Paste and Run this file.

-- 1. Kitchen Config Table
create table if not exists public.kitchen_config (
  room_code text primary key,
  store_name text not null default '专属私房小馆',
  table_label text not null default '01 号桌',
  welcome_note text not null default '全场终身免单，想吃什么直接点',
  updated_at timestamptz not null default now()
);

-- 2. Menu Items Table (Homemade / Takeout / Romantic Perks)
create table if not exists public.menu_items (
  id text primary key,
  room_code text not null default 'love-01',
  name text not null,
  category text not null,
  source_type text not null default 'homemade' check (source_type in ('homemade', 'takeout', 'perk')),
  description text not null default '',
  love_price text not null default '免单',
  image_url text not null default '',
  specs_json jsonb not null default '[]'::jsonb,
  stars integer not null default 3,
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.menu_items add column if not exists stars integer not null default 3;

create index if not exists idx_menu_items_room on public.menu_items (room_code, sort_order);

-- 3. Orders Table (No real payment; romantic receipt + status + review)
create table if not exists public.orders (
  id text primary key,
  room_code text not null default 'love-01',
  order_no text not null,
  items_json jsonb not null default '[]'::jsonb,
  meal_time text not null default '立刻开做',
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'cooking', 'served')),
  rating integer check (rating is null or (rating >= 1 and rating <= 5)),
  review text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_room_created on public.orders (room_code, created_at desc);

-- 4. Wishes Table (Cravings & Custom Dish Requests)
create table if not exists public.wishes (
  id text primary key,
  room_code text not null default 'love-01',
  dish_name text not null,
  source_type text not null default 'homemade' check (source_type in ('homemade', 'takeout', 'perk')),
  note text not null default '',
  status text not null default 'open' check (status in ('open', 'added')),
  created_at timestamptz not null default now()
);

create index if not exists idx_wishes_room_created on public.wishes (room_code, created_at desc);

-- 4b. Device Roles Table (Remembers which device opens directly in Kitchen mode)
create table if not exists public.device_roles (
  device_id text primary key,
  room_code text not null default 'love-01',
  default_mode text not null default 'customer' check (default_mode in ('customer', 'kitchen')),
  device_label text not null default '',
  updated_at timestamptz not null default now()
);

create index if not exists idx_device_roles_room on public.device_roles (room_code);

-- 5. Enable Row Level Security (RLS) & Explicit Table Grants (for new Supabase projects)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.kitchen_config to anon, authenticated;
grant select, insert, update, delete on table public.menu_items to anon, authenticated;
grant select, insert, update, delete on table public.orders to anon, authenticated;
grant select, insert, update, delete on table public.wishes to anon, authenticated;
grant select, insert, update, delete on table public.device_roles to anon, authenticated;

alter table public.kitchen_config enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.wishes enable row level security;
alter table public.device_roles enable row level security;

-- Anon access policies (private couple app identified by room_code)
-- Tighten with auth.uid() or a custom RPC if exposing publicly.
drop policy if exists "kitchen_config_all_anon" on public.kitchen_config;
create policy "kitchen_config_all_anon" on public.kitchen_config
  for all to anon, authenticated
  using (room_code <> '')
  with check (room_code <> '');

drop policy if exists "menu_items_all_anon" on public.menu_items;
create policy "menu_items_all_anon" on public.menu_items
  for all to anon, authenticated
  using (room_code <> '')
  with check (room_code <> '');

drop policy if exists "orders_all_anon" on public.orders;
create policy "orders_all_anon" on public.orders
  for all to anon, authenticated
  using (room_code <> '')
  with check (room_code <> '');

drop policy if exists "wishes_all_anon" on public.wishes;
create policy "wishes_all_anon" on public.wishes
  for all to anon, authenticated
  using (room_code <> '')
  with check (room_code <> '');

drop policy if exists "device_roles_all_anon" on public.device_roles;
create policy "device_roles_all_anon" on public.device_roles
  for all to anon, authenticated
  using (room_code <> '')
  with check (room_code <> '');

-- 6. Storage Bucket for Dish Photos
insert into storage.buckets (id, name, public)
values ('dish-photos', 'dish-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "dish_photos_public_read" on storage.objects;
create policy "dish_photos_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'dish-photos');

drop policy if exists "dish_photos_anon_insert" on storage.objects;
create policy "dish_photos_anon_insert" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'dish-photos');

drop policy if exists "dish_photos_anon_update" on storage.objects;
create policy "dish_photos_anon_update" on storage.objects
  for update to anon, authenticated
  using (bucket_id = 'dish-photos')
  with check (bucket_id = 'dish-photos');
