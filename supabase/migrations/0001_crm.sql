-- 0001_crm.sql: everything the Clink! CRM needs. Run once in a new Supabase project.
--
-- Who gets in: a login only works if its email is in public.allowed_emails.
-- Signed-out visitors, and accounts whose email isn't on that list, can read and write nothing.

create table public.allowed_emails (
  email     text primary key check (email = lower(trim(email))),
  added_at  timestamptz not null default now()
);

-- One row per CRM record. `data` is the record exactly as the page saves it.
create table public.crm_docs (
  collection  text not null check (collection in
    ('leads','projects','links','team','calendar','todos','tgtasks','tgdigests','todoprefs')),
  id          text not null check (id ~ '^[A-Za-z0-9_-]{1,128}$'),
  data        jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 262144),
  updated_at  timestamptz not null default now(),
  updated_by  uuid default auth.uid(),
  primary key (collection, id)
);

-- Checked in the database on every request. The email comes from the account itself, not the browser.
create function public.is_team() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.users u join public.allowed_emails a on a.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
  );
$$;
revoke all on function public.is_team() from public, anon;
grant execute on function public.is_team() to authenticated;

create function public.crm_docs_stamp() returns trigger
language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); new.updated_by := auth.uid(); return new; end $$;
create trigger crm_docs_stamp before insert or update on public.crm_docs
  for each row execute function public.crm_docs_stamp();

alter table public.allowed_emails enable row level security;  -- no policies: only the Supabase dashboard can change it
alter table public.crm_docs enable row level security;
revoke all on public.allowed_emails, public.crm_docs from anon, authenticated;
grant select, insert, update, delete on public.crm_docs to authenticated;

create policy "team reads"   on public.crm_docs for select to authenticated using ((select public.is_team()));
create policy "team adds"    on public.crm_docs for insert to authenticated with check ((select public.is_team()));
create policy "team edits"   on public.crm_docs for update to authenticated using ((select public.is_team())) with check ((select public.is_team()));
create policy "team deletes" on public.crm_docs for delete to authenticated using ((select public.is_team()));
