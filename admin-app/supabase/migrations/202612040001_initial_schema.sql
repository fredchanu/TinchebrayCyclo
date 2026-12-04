-- Tinchebray Cyclo 4.0
-- Schéma initial : données associatives privées, accès administrateur uniquement.
-- À exécuter dans le SQL Editor du projet Supabase créé en région UE.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

create or replace function public.is_club_admin()
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;
revoke all on function public.is_club_admin() from public;
grant execute on function public.is_club_admin() to authenticated;

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  email text,
  phone text,
  birth_date date,
  address text,
  postal_code text,
  city text,
  member_status text not null default 'active'
    check (member_status in ('active','former','prospect')),
  google_contact_resource_name text,
  drive_folder_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  season integer not null,
  membership_source text not null default 'paper'
    check (membership_source in ('helloasso','paper','manual')),
  license_type text,
  insurance_option text,
  federation_member_number text,
  federation_status text not null default 'to_process'
    check (federation_status in ('to_process','entered','validated','rejected','not_applicable')),
  payment_status text not null default 'pending'
    check (payment_status in ('pending','paid','partially_paid','refunded','not_applicable')),
  payment_amount numeric(10,2),
  payment_date date,
  helloasso_order_id text,
  documents_status text not null default 'incomplete'
    check (documents_status in ('incomplete','to_check','complete')),
  administrative_status text not null default 'new'
    check (administrative_status in ('new','in_progress','waiting_member','waiting_federation','complete')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(member_id, season)
);

create table if not exists public.member_documents (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  season integer not null,
  document_type text not null,
  drive_file_id text,
  received_at timestamptz,
  checked_at timestamptz,
  status text not null default 'to_check'
    check (status in ('missing','to_check','valid')),
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  due_at timestamptz,
  priority text not null default 'normal'
    check (priority in ('low','normal','high')),
  status text not null default 'todo'
    check (status in ('todo','in_progress','done','cancelled')),
  member_id uuid references public.members(id) on delete set null,
  membership_id uuid references public.memberships(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text,
  pinned boolean not null default false,
  reminder_at timestamptz,
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Toutes les tables contenant des données associatives sont privées.
do $$
declare t text;
begin
  foreach t in array array['members','memberships','member_documents','tasks','notes','audit_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "club admin full access" on public.%I', t);
    execute format('create policy "club admin full access" on public.%I for all to authenticated using (public.is_club_admin()) with check (public.is_club_admin())', t);
  end loop;
end $$;

drop policy if exists "admin can read own access" on public.admin_users;
create policy "admin can read own access"
  on public.admin_users for select to authenticated
  using (user_id = auth.uid());

-- Aucun auto-enregistrement public : l'utilisateur président est ajouté
-- manuellement dans admin_users après création de son compte Auth.
