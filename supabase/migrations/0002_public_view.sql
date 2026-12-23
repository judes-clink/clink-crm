-- 0002_public_view.sql: anyone with the link can SEE the CRM. Only the team list can change it.
-- Run once, after 0001. To make the CRM private again, run:
--   drop policy "anyone reads" on public.crm_docs; revoke select on public.crm_docs from anon;
grant select on public.crm_docs to anon;
create policy "anyone reads" on public.crm_docs for select to anon, authenticated using (true);
