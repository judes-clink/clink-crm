-- 0001_core_schema.sql
-- Clink! CRM core schema: people, roles, CRM records, projects, links and audit log.
-- Safe to read top to bottom. Run once in the Supabase SQL editor (or with `supabase db push`).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('admin', 'member');

create type public.org_type as enum (
  'event_organiser', 'network', 'club_or_venue', 'corporate',
  'government_or_agency', 'education', 'other'
);

-- The four pipeline stages, in order.
create type public.lead_stage as enum ('cold_outreach', 'warm_contact', 'demo_pitch', 'signed');
create type public.lead_status as enum ('active', 'on_hold', 'lost');
create type public.lead_priority as enum ('strong', 'good_to_know');
create type public.interest_level as enum ('hot', 'warm', 'cool');

create type public.activity_type as enum ('note', 'email', 'call', 'meeting', 'demo', 'telegram_update');

create type public.project_status as enum ('ideation', 'planning', 'confirmed', 'live', 'wrap_up', 'done', 'cancelled');

create type public.project_link_type as enum (
  'impact_report', 'granola_call', 'internal_report', 'external_report',
  'media', 'contract', 'invoice', 'other'
);

create type public.email_status as enum ('draft', 'approved', 'sent');

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Profiles (one per login) and roles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  full_name   text,
  role        public.app_role not null default 'member',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Role check used by every RLS policy. SECURITY DEFINER so it can read profiles
-- without being blocked by profiles' own RLS. Never trusts anything from the browser.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_team()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid());
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_team() from public;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_team() to authenticated;

-- New Supabase Auth user -> profile with the member role.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only admins (or the SQL editor / service role, where auth.uid() is null) may change a role.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Only admins can change roles';
  end if;
  return new;
end $$;

create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Team members (people we assign work to; may or may not have a login)
-- ---------------------------------------------------------------------------
create table public.team_members (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid unique references public.profiles (id) on delete set null,
  name         text not null,
  initials     text,
  role_title   text,
  telegram_id  text unique,
  clink_email  text,
  is_bd        boolean not null default true,  -- shows in the Business Development team card
  active       boolean not null default true,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- CRM records
-- ---------------------------------------------------------------------------
create table public.organisations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  type        public.org_type,
  website     text,
  notes       text,
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.events_met_at (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  event_date  date,
  location    text,
  notes       text,
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now()
);

create table public.contacts (
  id               uuid primary key default gen_random_uuid(),
  name             text,
  organisation_id  uuid references public.organisations (id) on delete set null,
  role             text,
  background       text,
  association      text,
  email            text,
  phone_or_telegram text,
  linkedin         text,
  met_at_event_id  uuid references public.events_met_at (id) on delete set null,
  notes            text,
  is_sample        boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint contacts_name_or_org check (nullif(trim(name), '') is not null or organisation_id is not null)
);

create table public.leads (
  id                  uuid primary key default gen_random_uuid(),
  title               text,                     -- optional short name for the opportunity
  organisation_id     uuid references public.organisations (id) on delete set null,
  primary_contact_id  uuid references public.contacts (id) on delete set null,
  owner_id            uuid references public.team_members (id) on delete set null,
  priority            public.lead_priority,
  interest            public.interest_level,
  stage               public.lead_stage,        -- blank allowed: imported rows needing review
  status              public.lead_status not null default 'active',
  needs_review        boolean not null default false,
  source              text,
  met_at_event_id     uuid references public.events_met_at (id) on delete set null,
  next_follow_up_date date,
  follow_up_item      text,
  demo_date           date,
  last_contacted_date date,
  estimated_value     numeric(12, 2),
  notes               text,
  is_sample           boolean not null default false,
  created_by          uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint leads_name_or_org check (nullif(trim(title), '') is not null or organisation_id is not null)
);

create index leads_stage_idx on public.leads (stage) where status = 'active';
create index leads_follow_up_idx on public.leads (next_follow_up_date);
create index leads_owner_idx on public.leads (owner_id);

create table public.stage_history (
  id          uuid primary key default gen_random_uuid(),
  lead_id     uuid not null references public.leads (id) on delete cascade,
  old_stage   public.lead_stage,
  new_stage   public.lead_stage,
  changed_by  uuid references public.profiles (id) on delete set null default auth.uid(),
  changed_at  timestamptz not null default now()
);

create table public.activities (
  id            uuid primary key default gen_random_uuid(),
  lead_id       uuid references public.leads (id) on delete cascade,
  contact_id    uuid references public.contacts (id) on delete cascade,
  type          public.activity_type not null default 'note',
  summary       text not null,
  activity_date date not null default current_date,
  author_id     uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at    timestamptz not null default now(),
  constraint activities_target check (lead_id is not null or contact_id is not null)
);

-- ---------------------------------------------------------------------------
-- Projects / events (with ownership tags and "where things left off")
-- ---------------------------------------------------------------------------
create table public.projects (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null,
  lead_id             uuid references public.leads (id) on delete set null,
  client_org_id       uuid references public.organisations (id) on delete set null,
  start_date          date,
  end_date            date,
  location            text,
  status              public.project_status not null default 'planning',
  fee                 numeric(12, 2),
  sourced_by_id       uuid references public.team_members (id) on delete set null,
  project_leader_id   uuid references public.team_members (id) on delete set null,
  project_manager_id  uuid references public.team_members (id) on delete set null,
  left_off            text,          -- "where things left off"
  left_off_updated_at timestamptz,
  left_off_updated_by uuid references public.profiles (id) on delete set null,
  notes               text,
  is_sample           boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint projects_dates check (end_date is null or start_date is null or end_date >= start_date)
);

create index projects_start_idx on public.projects (start_date);

-- Stamp who/when whenever "where things left off" changes.
create or replace function public.stamp_left_off()
returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' or new.left_off is distinct from old.left_off then
    new.left_off_updated_at := now();
    new.left_off_updated_by := auth.uid();
  end if;
  return new;
end $$;

create trigger projects_left_off before insert or update on public.projects
  for each row execute function public.stamp_left_off();

create table public.project_links (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects (id) on delete cascade,
  label       text not null,
  url         text not null,
  type        public.project_link_type not null default 'other',
  added_by    uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now(),
  constraint project_links_https check (url ~* '^https?://')
);

-- ---------------------------------------------------------------------------
-- cLINK library (team-wide important links) and Storage Box (admin only)
-- ---------------------------------------------------------------------------
create table public.library_links (
  id           uuid primary key default gen_random_uuid(),
  label        text not null,
  url          text not null,
  category     text,
  access_note  text,     -- e.g. "Login is in 1Password > Clink Shared". Do NOT store raw passwords.
  pinned       boolean not null default false,
  sort_order   integer not null default 0,
  added_by     uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  constraint library_links_https check (url ~* '^https?://')
);

create table public.storage_links (
  id          uuid primary key default gen_random_uuid(),
  label       text not null,
  url         text,        -- may be blank until the link is filled in
  category    text,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Email drafts and settings
-- ---------------------------------------------------------------------------
create table public.email_drafts (
  id           uuid primary key default gen_random_uuid(),
  lead_id      uuid references public.leads (id) on delete cascade,
  contact_id   uuid references public.contacts (id) on delete cascade,
  subject      text,
  body         text,
  status       public.email_status not null default 'draft',
  created_by   uuid references public.profiles (id) on delete set null default auth.uid(),
  approved_by  uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Key/value settings (email template, tone examples, summit target, etc.). Admin-editable.
create table public.app_settings (
  key         text primary key,
  value       jsonb,
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Audit log: stage changes and deletions
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id          bigint generated always as identity primary key,
  table_name  text not null,
  record_id   uuid,
  action      text not null,
  old_data    jsonb,
  new_data    jsonb,
  actor_id    uuid default auth.uid(),
  created_at  timestamptz not null default now()
);

create or replace function public.audit_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_log (table_name, record_id, action, old_data)
  values (tg_table_name, old.id, 'delete', to_jsonb(old));
  return old;
end $$;

create or replace function public.audit_lead_stage()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.stage is distinct from old.stage then
    insert into public.stage_history (lead_id, old_stage, new_stage)
    values (new.id, old.stage, new.stage);
    insert into public.audit_log (table_name, record_id, action, old_data, new_data)
    values ('leads', new.id, 'stage_change',
            jsonb_build_object('stage', old.stage), jsonb_build_object('stage', new.stage));
  end if;
  return new;
end $$;

create trigger leads_stage_audit after update of stage on public.leads
  for each row execute function public.audit_lead_stage();

do $$
declare t text;
begin
  foreach t in array array['organisations','contacts','leads','projects','project_links',
                           'activities','events_met_at','library_links','storage_links','email_drafts']
  loop
    execute format('create trigger %I_audit_delete after delete on public.%I
                    for each row execute function public.audit_delete()', t, t);
  end loop;
  foreach t in array array['organisations','contacts','leads','projects','email_drafts']
  loop
    execute format('create trigger %I_touch before update on public.%I
                    for each row execute function public.touch_updated_at()', t, t);
  end loop;
end $$;
