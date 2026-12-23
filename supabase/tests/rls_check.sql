-- Run after local_auth_stub.sql and the migration, with ON_ERROR_STOP=1. Any failed check raises an error.
insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a','Team@clink.test',now()),
  ('00000000-0000-0000-0000-00000000000b','stranger@clink.test',now()),
  ('00000000-0000-0000-0000-00000000000c','unconfirmed@clink.test',null);
insert into public.allowed_emails(email) values ('team@clink.test'),('unconfirmed@clink.test');
insert into public.crm_docs(collection,id,data) values ('leads','x','{"org":"Test"}');

set role anon;
do $$ begin perform 1 from public.crm_docs; raise exception 'FAILED: signed-out read';
exception when insufficient_privilege then raise notice 'ok: signed-out cannot read'; end $$;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
do $$ begin
  if (select count(*) from public.crm_docs) <> 1 then raise exception 'FAILED: team read'; end if;
  insert into public.crm_docs(collection,id,data) values ('leads','y','{}');
  update public.crm_docs set data='{"a":1}' where id='y';
  delete from public.crm_docs where id='y';
  raise notice 'ok: team reads, adds, edits, deletes';
  begin perform 1 from public.allowed_emails; raise exception 'FAILED: allow-list readable';
  exception when insufficient_privilege then raise notice 'ok: allow-list hidden'; end;
end $$;
do $$ declare u text; begin
  foreach u in array array['00000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-00000000000c'] loop
    perform set_config('request.jwt.claim.sub',u,false);
    if exists (select 1 from public.crm_docs) then raise exception 'FAILED: % can read',u; end if;
    begin insert into public.crm_docs(collection,id,data) values ('leads','z','{}'); raise exception 'FAILED: % can add',u;
    exception when insufficient_privilege then null; end;
  end loop;
  raise notice 'ok: accounts off the list, or unconfirmed, get nothing';
end $$;

-- Public view (run after 0002): signed-out visitors can read, and still cannot change anything.
reset role;
\i supabase/migrations/0002_public_view.sql
set role anon;
select set_config('request.jwt.claim.sub','',false);
do $$ begin
  if not exists (select 1 from public.crm_docs) then raise exception 'FAILED: signed-out cannot view'; end if;
  begin insert into public.crm_docs(collection,id,data) values ('leads','q','{}'); raise exception 'FAILED: anon add'; exception when insufficient_privilege then null; end;
  begin update public.crm_docs set data='{}'; raise exception 'FAILED: anon edit'; exception when insufficient_privilege then null; end;
  begin delete from public.crm_docs; raise exception 'FAILED: anon delete'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.allowed_emails; raise exception 'FAILED: anon sees team list'; exception when insufficient_privilege then null; end;
  raise notice 'ok: visitors view only';
end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b',false);
do $$ declare n int; begin
  update public.crm_docs set data='{}'; get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAILED: stranger edit'; end if;
  delete from public.crm_docs; get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAILED: stranger delete'; end if;
  raise notice 'ok: signed-in stranger views only';
end $$;
