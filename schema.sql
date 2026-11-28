-- MediTrail Phase 1 schema
-- Run in the Supabase SQL editor.
-- NOTE: review RLS policies carefully before using real patient data.

create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('patient', 'doctor', 'hospital', 'laboratory', 'admin');
  end if;
  if not exists (select 1 from pg_type where typname = 'record_status') then
    create type public.record_status as enum ('pending', 'verified', 'uploaded', 'failed');
  end if;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role public.user_role not null default 'patient',
  phone text,
  location text,
  health_id text unique,
  created_at timestamptz not null default now()
);

create table if not exists public.providers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete set null,
  name text not null,
  type text not null,
  registration_reference text,
  location text,
  verification_status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.medical_records (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  category text not null,
  record_date date not null,
  source_provider_id uuid references public.providers(id) on delete set null,
  source_label text not null,
  storage_path text not null,
  content_hash text not null,
  proof_reference text,
  status public.record_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.consent_permissions (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  grantee_id uuid not null references public.profiles(id) on delete cascade,
  purpose text not null,
  scope text not null,
  record_ids uuid[] not null default '{}',
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.access_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  record_id uuid references public.medical_records(id) on delete set null,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  proof_reference text,
  created_at timestamptz not null default now()
);

create index if not exists medical_records_patient_idx on public.medical_records(patient_id);
create index if not exists medical_records_source_idx on public.medical_records(source_provider_id);
create index if not exists consent_patient_idx on public.consent_permissions(patient_id);
create index if not exists consent_grantee_idx on public.consent_permissions(grantee_id);
create index if not exists audit_actor_idx on public.access_audit(actor_id);
create index if not exists audit_record_idx on public.access_audit(record_id);

-- Helper: can the current user access a record?
-- Security definer avoids recursive RLS checks against consent_permissions.
create or replace function public.has_record_access(p_record_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.medical_records r
    where r.id = p_record_id
      and r.patient_id = auth.uid()
  )
  or exists (
    select 1
    from public.medical_records r
    join public.consent_permissions c
      on c.patient_id = r.patient_id
    where r.id = p_record_id
      and c.grantee_id = auth.uid()
      and c.revoked_at is null
      and c.expires_at > now()
      and (cardinality(c.record_ids) = 0 or r.id = any(c.record_ids))
  );
$$;

alter table public.profiles enable row level security;
alter table public.providers enable row level security;
alter table public.medical_records enable row level security;
alter table public.consent_permissions enable row level security;
alter table public.access_audit enable row level security;

drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
for select using (
  id = auth.uid()
  or exists (
    select 1 from public.consent_permissions c
    where c.patient_id = profiles.id
      and c.grantee_id = auth.uid()
      and c.revoked_at is null
      and c.expires_at > now()
  )
);

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self" on public.profiles
for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "providers_select" on public.providers;
create policy "providers_select" on public.providers for select using (true);

drop policy if exists "providers_insert_owner" on public.providers;
create policy "providers_insert_owner" on public.providers
for insert with check (owner_id = auth.uid());

drop policy if exists "providers_update_owner_or_admin" on public.providers;
create policy "providers_update_owner_or_admin" on public.providers
for update using (
  owner_id = auth.uid()
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
);

drop policy if exists "records_select" on public.medical_records;
create policy "records_select" on public.medical_records
for select using (public.has_record_access(id));

drop policy if exists "records_insert" on public.medical_records;
create policy "records_insert" on public.medical_records
for insert with check (
  patient_id = auth.uid()
  or exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role in ('doctor', 'hospital', 'laboratory')
  )
);

drop policy if exists "records_update" on public.medical_records;
create policy "records_update" on public.medical_records
for update using (
  patient_id = auth.uid()
  or exists (
    select 1 from public.providers pr
    where pr.id = source_provider_id
      and pr.owner_id = auth.uid()
      and pr.verification_status = 'verified'
  )
);

drop policy if exists "consent_select" on public.consent_permissions;
create policy "consent_select" on public.consent_permissions
for select using (patient_id = auth.uid() or grantee_id = auth.uid());

drop policy if exists "consent_insert_patient" on public.consent_permissions;
create policy "consent_insert_patient" on public.consent_permissions
for insert with check (patient_id = auth.uid());

drop policy if exists "consent_update_patient" on public.consent_permissions;
create policy "consent_update_patient" on public.consent_permissions
for update using (patient_id = auth.uid()) with check (patient_id = auth.uid());

drop policy if exists "audit_insert" on public.access_audit;
create policy "audit_insert" on public.access_audit
for insert with check (actor_id = auth.uid());

drop policy if exists "audit_select" on public.access_audit;
create policy "audit_select" on public.access_audit
for select using (
  actor_id = auth.uid()
  or exists (
    select 1 from public.medical_records r
    where r.id = access_audit.record_id and r.patient_id = auth.uid()
  )
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
);
