-- PuneGaadi Stage 1 Foundation: Schema, Indexes, Triggers, and Row-Level Security Policies
-- Compatible with PostgreSQL 15+ / Supabase (Postgres + Auth + Storage)

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.seller_type as enum ('dealer', 'individual');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.car_body_type as enum (
    'hatchback',
    'sedan',
    'suv',
    'muv',
    'coupe',
    'pickup',
    'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.service_history as enum ('full', 'partial', 'none');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.car_status as enum ('draft', 'active', 'sold');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.car_visibility as enum ('public', 'link_only');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.car_photo_kind as enum (
    'front',
    'rear',
    'left',
    'right',
    'interior',
    'dashboard',
    'odometer',
    'engine',
    'extra'
  );
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------------
create table if not exists public.dealers (
  id uuid primary key default gen_random_uuid(),
  user_id text not null unique,
  name text not null,
  slug text not null unique,
  phone text not null,
  whatsapp_number text not null,
  address text not null,
  area text not null,
  seller_type public.seller_type not null default 'dealer',
  logo_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.cars (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers(id) on delete cascade,
  reg_number text not null,
  make text not null,
  model text not null,
  variant text,
  body_type public.car_body_type not null default 'other',
  year integer not null,
  fuel text not null,
  transmission text not null,
  km_driven integer not null,
  owner_count integer not null default 1,
  price_inr integer not null,
  insurance_valid_till date,
  fitness_valid_till date,
  color text,
  keys_count integer,
  service_history public.service_history not null default 'none',
  accident_free boolean,
  pending_work text,
  pending_work_included_in_price boolean,
  reason_for_selling text,
  status public.car_status not null default 'draft',
  visibility public.car_visibility not null default 'public',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cars_reg_number_format_chk check (
    reg_number ~ '^([A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}|[0-9]{2}BH[0-9]{4}[A-Z]{1,2})$'
  ),
  constraint cars_price_positive_chk check (price_inr > 0),
  constraint cars_km_non_negative_chk check (km_driven >= 0),
  constraint cars_owner_count_positive_chk check (owner_count >= 1)
);

create table if not exists public.car_photos (
  id uuid primary key default gen_random_uuid(),
  car_id uuid not null references public.cars(id) on delete cascade,
  url text not null,
  position integer not null default 0,
  kind public.car_photo_kind not null default 'extra'
);

-- ---------------------------------------------------------------------------
-- 3. Indexes & Triggers
-- ---------------------------------------------------------------------------
-- Registration number must be unique across active listings only
create unique index if not exists cars_active_reg_number_uniq
  on public.cars (reg_number)
  where status = 'active';

create index if not exists cars_public_browse_idx
  on public.cars (status, visibility, created_at desc);

create index if not exists cars_dealer_id_idx
  on public.cars (dealer_id);

create index if not exists car_photos_car_position_idx
  on public.car_photos (car_id, position);

create or replace function public.set_cars_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_cars_updated_at on public.cars;
create trigger trg_cars_updated_at
  before update on public.cars
  for each row execute function public.set_cars_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Row-Level Security Policies (Supabase Auth)
-- ---------------------------------------------------------------------------
alter table public.dealers enable row level security;
alter table public.cars enable row level security;
alter table public.car_photos enable row level security;

-- Dealers: public read for dealer storefront info; owning user manages own profile
drop policy if exists "dealers_public_read" on public.dealers;
create policy "dealers_public_read"
  on public.dealers
  for select
  using (true);

drop policy if exists "dealers_owner_insert" on public.dealers;
create policy "dealers_owner_insert"
  on public.dealers
  for insert
  with check (auth.uid()::text = user_id);

drop policy if exists "dealers_owner_update" on public.dealers;
create policy "dealers_owner_update"
  on public.dealers
  for update
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);

-- Cars: anyone can read active public cars and active link_only cars by direct link.
-- Public listing queries filter `visibility = 'public'`; direct-link detail pages query by `id`.
-- Owning dealer can read, create, update, and delete all of their own cars.
drop policy if exists "cars_public_and_link_only_read" on public.cars;
create policy "cars_public_and_link_only_read"
  on public.cars
  for select
  using (
    (status = 'active' and visibility in ('public', 'link_only'))
    or exists (
      select 1
      from public.dealers d
      where d.id = cars.dealer_id
        and d.user_id = auth.uid()::text
    )
  );

drop policy if exists "cars_owner_insert" on public.cars;
create policy "cars_owner_insert"
  on public.cars
  for insert
  with check (
    exists (
      select 1
      from public.dealers d
      where d.id = cars.dealer_id
        and d.user_id = auth.uid()::text
    )
  );

drop policy if exists "cars_owner_update" on public.cars;
create policy "cars_owner_update"
  on public.cars
  for update
  using (
    exists (
      select 1
      from public.dealers d
      where d.id = cars.dealer_id
        and d.user_id = auth.uid()::text
    )
  )
  with check (
    exists (
      select 1
      from public.dealers d
      where d.id = cars.dealer_id
        and d.user_id = auth.uid()::text
    )
  );

drop policy if exists "cars_owner_delete" on public.cars;
create policy "cars_owner_delete"
  on public.cars
  for delete
  using (
    exists (
      select 1
      from public.dealers d
      where d.id = cars.dealer_id
        and d.user_id = auth.uid()::text
    )
  );

-- Car Photos: readable whenever parent car is readable; mutable only by owning dealer
drop policy if exists "car_photos_read_via_car" on public.car_photos;
create policy "car_photos_read_via_car"
  on public.car_photos
  for select
  using (
    exists (
      select 1
      from public.cars c
      left join public.dealers d on d.id = c.dealer_id
      where c.id = car_photos.car_id
        and (
          (c.status = 'active' and c.visibility in ('public', 'link_only'))
          or d.user_id = auth.uid()::text
        )
    )
  );

drop policy if exists "car_photos_owner_insert" on public.car_photos;
create policy "car_photos_owner_insert"
  on public.car_photos
  for insert
  with check (
    exists (
      select 1
      from public.cars c
      join public.dealers d on d.id = c.dealer_id
      where c.id = car_photos.car_id
        and d.user_id = auth.uid()::text
    )
  );

drop policy if exists "car_photos_owner_update" on public.car_photos;
create policy "car_photos_owner_update"
  on public.car_photos
  for update
  using (
    exists (
      select 1
      from public.cars c
      join public.dealers d on d.id = c.dealer_id
      where c.id = car_photos.car_id
        and d.user_id = auth.uid()::text
    )
  )
  with check (
    exists (
      select 1
      from public.cars c
      join public.dealers d on d.id = c.dealer_id
      where c.id = car_photos.car_id
        and d.user_id = auth.uid()::text
    )
  );

drop policy if exists "car_photos_owner_delete" on public.car_photos;
create policy "car_photos_owner_delete"
  on public.car_photos
  for delete
  using (
    exists (
      select 1
      from public.cars c
      join public.dealers d on d.id = c.dealer_id
      where c.id = car_photos.car_id
        and d.user_id = auth.uid()::text
    )
  );

-- ---------------------------------------------------------------------------
-- 5. Storage Bucket & Policies (Supabase Storage for car photos)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('car-photos', 'car-photos', true)
on conflict (id) do nothing;

drop policy if exists "car_photos_storage_public_read" on storage.objects;
create policy "car_photos_storage_public_read"
  on storage.objects
  for select
  using (bucket_id = 'car-photos');

drop policy if exists "car_photos_storage_dealer_upload" on storage.objects;
create policy "car_photos_storage_dealer_upload"
  on storage.objects
  for insert
  with check (
    bucket_id = 'car-photos'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "car_photos_storage_dealer_delete" on storage.objects;
create policy "car_photos_storage_dealer_delete"
  on storage.objects
  for delete
  using (
    bucket_id = 'car-photos'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );
