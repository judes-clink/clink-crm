-- 0002_row_level_security.sql
-- Row Level Security for every table.
--   Signed-out visitors: nothing.
--   Members: read and write CRM records, cannot delete, cannot touch settings,
--            team list or the Storage Box, cannot read the audit log.
--   Admins: everything.
-- Roles are checked in the database with public.is_admin() / public.is_team(),
-- never taken from the browser.

-- Signed-out visitors (the "anon" role) get no table access at all.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;

do $$
declare t text;
begin
  foreach t in array array[
    'profiles','team_members','organisations','events_met_at','contacts','leads',
    'stage_history','activities','projects','project_links','library_links',
    'storage_links','email_drafts','app_settings','audit_log']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Shared CRM tables: team can read/insert/update, only admins delete.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'organisations','events_met_at','contacts','leads','activities',
    'projects','project_links','library_links','email_drafts']
  loop
    execute format('create policy "team can read" on public.%I for select to authenticated using (public.is_team())', t);
    execute format('create policy "team can add" on public.%I for insert to authenticated with check (public.is_team())', t);
    execute format('create policy "team can edit" on public.%I for update to authenticated using (public.is_team()) with check (public.is_team())', t);
    execute format('create policy "admins can delete" on public.%I for delete to authenticated using (public.is_admin())', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Profiles: team can see who is who; you can edit your own name; admins edit anyone.
-- Role changes are additionally blocked for non-admins by the profiles_guard_role trigger.
-- ---------------------------------------------------------------------------
create policy "team can read profiles" on public.profiles
  for select to authenticated using (public.is_team());
create policy "edit own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "admins edit profiles" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete profiles" on public.profiles
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Team members: everyone reads, admins manage.
-- ---------------------------------------------------------------------------
create policy "team can read team" on public.team_members
  for select to authenticated using (public.is_team());
create policy "admins manage team" on public.team_members
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Stage history: readable by team, written only by the trigger.
-- ---------------------------------------------------------------------------
create policy "team can read stage history" on public.stage_history
  for select to authenticated using (public.is_team());

-- ---------------------------------------------------------------------------
-- Settings: team can read (the email generator needs the template), admins edit.
-- ---------------------------------------------------------------------------
create policy "team can read settings" on public.app_settings
  for select to authenticated using (public.is_team());
create policy "admins manage settings" on public.app_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Admin-only tables.
-- ---------------------------------------------------------------------------
create policy "admins only" on public.storage_links
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "admins read audit log" on public.audit_log
  for select to authenticated using (public.is_admin());
