-- Dr Cherrate Dental Clinic schema. Run once in Supabase SQL editor.
create extension if not exists pgcrypto;
create table if not exists public.appointments (
 id uuid primary key default gen_random_uuid(), first_name text not null, last_name text not null,
 phone text not null, address text not null, email text, problem text not null,
 patient_note text, appointment_date date not null, appointment_time time not null,
 status text not null default 'pending' check(status in ('pending','confirmed','completed','no_show','cancelled')),
 admin_note text, created_at timestamptz not null default now(),
 constraint appointment_half_hour check(extract(minute from appointment_time) in (0,30))
);
create unique index if not exists appointments_unique_active_slot on public.appointments(appointment_date,appointment_time) where status <> 'cancelled';
create index if not exists appointments_date_idx on public.appointments(appointment_date,appointment_time);
create table if not exists public.site_settings(id text primary key check(id='main'),value jsonb not null default '{}'::jsonb,updated_at timestamptz not null default now());
alter table public.appointments enable row level security;
alter table public.site_settings enable row level security;
-- No public policies. All DB access is server-side with the service-role key.
insert into public.site_settings(id,value) values('main', '{"clinic_name":{"ar":"عيادة الدكتور الشراتي المهدي","fr":"Cabinet Dentaire Dr CHERRATE El Mehdi","en":"Dr CHERRATE El Mehdi Dental Clinic"},"phone":"+212535695447","whatsapp":"212535695447","email":"","address":{"ar":"فاس، المغرب","fr":"Fès, Maroc","en":"Fez, Morocco"},"hours":{"mon":["09:00","13:00","14:00","19:00"],"tue":["09:00","13:00","14:00","19:00"],"wed":["09:00","13:00","14:00","19:00"],"thu":["09:00","13:00","14:00","19:00"],"fri":["09:00","13:00","14:00","19:00"],"sat":["09:00","13:00"],"sun":[]},"holidays":[],"services":[],"gallery":[]}') on conflict(id) do nothing;
alter table public.appointments add column if not exists patient_note text;
alter table public.appointments add column if not exists admin_note text;


-- Media storage: public read for published clinic media; uploads are performed only server-side
-- with the service-role key after the admin session has been verified.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('clinic-media','clinic-media',true,31457280,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public=true,file_size_limit=31457280,allowed_mime_types=excluded.allowed_mime_types;
