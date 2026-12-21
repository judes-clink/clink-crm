-- 0003_reference_data.sql
-- Real starting data: the team and the Storage Box links.
-- Telegram IDs and Clink emails are left blank; fill them in Settings later.

insert into public.team_members (name, initials, role_title) values
  ('Judy',     'JU', 'Admin'),
  ('Nathan',   'NA', 'Admin'),
  ('Shingles', 'SH', null),
  ('Vitthal',  'VI', null),
  ('Esther',   'ES', null),
  ('Xubin',    'XU', null),
  ('Jayhan',   'JA', null),
  ('Jarrett',  'JT', null);

insert into public.storage_links (label, url, category, sort_order) values
  ('Internal reports', 'https://drive.google.com/drive/folders/1QXcG5NrJG9DoJQvMLTtiy-Ic5yPramRo?usp=sharing', 'Reports', 10),
  ('External reports', 'https://drive.google.com/drive/folders/16KoatklpHGG1-ooOrLJRKj3bwZHYgJjk?usp=sharing', 'Reports', 20),
  ('Media',            'https://drive.google.com/drive/folders/1eYBps0CitNkIFCg2QPtNjmvPA6joPv-H?usp=sharing', 'Media',   30),
  ('Main pitch',       'https://pitch.clink.asia/', 'Pitch', 40),
  ('Welcome slides: Clink! team onboarding (1920 x 1080px)', null, 'Onboarding', 50),
  ('16/12/26 Impart party photos', null, 'Media', 60);

insert into public.library_links (label, url, category, pinned, sort_order) values
  ('Main pitch', 'https://pitch.clink.asia/', 'Pitch', true, 10);
