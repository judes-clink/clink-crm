-- delete_sample_data.sql
-- Removes every record created by sample_data.sql (all rows with is_sample = true).
-- Real records are never touched.
delete from public.projects      where is_sample;
delete from public.leads         where is_sample;
delete from public.contacts      where is_sample;
delete from public.events_met_at where is_sample;
delete from public.organisations where is_sample;
