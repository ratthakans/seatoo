-- Seatoo.co Production PostgreSQL Schema (Supabase Ready)
-- Run this in Supabase SQL Editor to migrate from JSON store to Postgres

create table if not exists public.users (
  id text primary key,
  phone text unique not null,
  name text not null,
  email text,
  role text not null default 'traveler'
    check (role in ('traveler','driver','pier','captain','shop','resort','brand','admin')),
  partner_id text,
  resort_slug text,
  brand_name text,
  points integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.trips (
  code text primary key,
  user_id text not null references public.users(id),
  status text not null default 'pending_payment'
    check (status in ('pending_payment','confirmed','in_progress','completed','cancelled')),
  contact_name text not null,
  contact_phone text not null,
  contact_email text,
  travelers integer not null default 2,
  destination text not null default 'koh-lipe',
  origin text not null default 'hdy',
  depart_date date not null,
  return_date date not null,
  flight_code text,
  flight_time text,
  return_flight_code text,
  dropoff_resort text,
  passengers_json jsonb not null default '[]'::jsonb,
  pdpa_accepted_at timestamptz,
  cart_json jsonb not null,
  schedule_json jsonb,
  pricing_json jsonb not null,
  payment_method text,
  payment_ref text,
  paid_at timestamptz,
  delay_reported boolean not null default false,
  events_json jsonb not null default '[]'::jsonb,
  purchased_try_on jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.trip_legs (
  id text not null,
  trip_code text not null references public.trips(code) on delete cascade,
  leg_type text not null check (leg_type in ('van','pier','longtail','experience','return')),
  title_th text not null,
  title_en text not null,
  leg_date date not null,
  leg_time text not null,
  location_th text not null,
  location_en text not null,
  partner_id text not null,
  status text not null default 'assigned'
    check (status in ('assigned','accepted','checked_in','completed','declined')),
  payout_amount integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (trip_code, id)
);

create table if not exists public.splits (
  id text primary key,
  trip_code text not null references public.trips(code) on delete cascade,
  experience_slug text not null,
  trip_date date not null,
  depart_time text not null,
  total_amount integer not null,
  total_slots integer not null,
  per_person_amount integer not null,
  organizer_name text not null,
  participants_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.advisories (
  destination text primary key,
  level text not null check (level in ('calm','moderate','suspended')),
  wave text not null,
  wind text not null,
  note_th text not null,
  note_en text not null,
  zones_th text not null,
  zones_en text not null,
  reported_by text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.payouts (
  id text primary key,
  partner_id text not null,
  trip_code text not null references public.trips(code) on delete cascade,
  leg_id text not null,
  amount integer not null,
  status text not null default 'pending' check (status in ('pending','paid')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table if not exists public.waitlist (
  id text primary key,
  destination text not null,
  contact text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_trips_user on public.trips(user_id);
create index if not exists idx_trips_depart on public.trips(depart_date);
create index if not exists idx_legs_partner on public.trip_legs(partner_id, leg_date);
create index if not exists idx_payouts_partner on public.payouts(partner_id, status);
