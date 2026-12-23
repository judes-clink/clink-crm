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
