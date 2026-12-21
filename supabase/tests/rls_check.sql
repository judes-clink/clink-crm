-- rls_check.sql
-- Checks that signed-out visitors and members cannot reach admin-only data.
-- Run after the migrations and sample data. Any failed check raises an error.

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@clink.test'),
  ('00000000-0000-0000-0000-00000000000b', 'member@clink.test');
update public.profiles set role = 'admin' where email = 'admin@clink.test';

create or replace function pg_temp.expect(ok boolean, what text) returns void language plpgsql as $$
begin
  if not ok then raise exception 'FAILED: %', what; end if;
  raise notice 'ok: %', what;
end $$;

-- 1. Signed-out visitor
set role anon;
do $$ begin
  begin perform 1 from public.leads limit 1; raise exception 'FAILED: anon read leads';
  exception when insufficient_privilege then raise notice 'ok: anon cannot read leads'; end;
  begin perform 1 from public.storage_links limit 1; raise exception 'FAILED: anon read storage_links';
  exception when insufficient_privilege then raise notice 'ok: anon cannot read storage_links'; end;
end $$;
reset role;

-- 2. Member
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
select pg_temp.expect((select count(*) from public.leads) > 0, 'member can read leads');
select pg_temp.expect((select count(*) from public.projects) > 0, 'member can read projects');
select pg_temp.expect((select count(*) from public.storage_links) = 0, 'member sees no storage_links');
select pg_temp.expect((select count(*) from public.audit_log) = 0, 'member sees no audit_log');
select pg_temp.expect(not public.is_admin(), 'member is not admin');
do $$ declare n int; begin
  delete from public.leads where true; get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAILED: member deleted leads'; end if;
  raise notice 'ok: member cannot delete leads';
  insert into public.storage_links (label) values ('x');
  raise exception 'FAILED: member inserted storage link';
exception when insufficient_privilege then raise notice 'ok: member cannot add storage links';
end $$;
do $$ begin
  update public.profiles set role = 'admin' where id = auth.uid();
  raise exception 'FAILED: member promoted self';
exception when raise_exception then
  if sqlerrm like 'FAILED%' then raise; end if;
  raise notice 'ok: member cannot promote self (%)', sqlerrm;
end $$;
do $$ begin
  update public.app_settings set value = '1' where true;
  insert into public.app_settings (key, value) values ('x', '1');
  raise exception 'FAILED: member changed settings';
exception when insufficient_privilege then raise notice 'ok: member cannot change settings';
end $$;
-- Member can log and move a lead; stage change writes history.
update public.leads set stage = 'signed' where organisation_id = (select id from public.organisations where name = '[Sample] Marina Tech Summit');
select pg_temp.expect((select count(*) from public.stage_history) = 1, 'stage change wrote stage_history');
reset role;

-- 3. Admin
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select pg_temp.expect(public.is_admin(), 'admin is admin');
select pg_temp.expect((select count(*) from public.storage_links) = 6, 'admin sees storage_links');
select pg_temp.expect((select count(*) from public.audit_log) >= 1, 'admin sees audit_log');
reset role;
select 'ALL RLS CHECKS PASSED' as result;
