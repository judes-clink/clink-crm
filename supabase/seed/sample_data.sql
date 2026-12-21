-- sample_data.sql
-- FAKE records so you can see the dashboard and pipeline bar working.
-- Every row here is marked is_sample = true and names start with "[Sample]".
-- Remove them all at once with supabase/seed/delete_sample_data.sql.

with orgs as (
  insert into public.organisations (name, type, website, is_sample) values
    ('[Sample] Harbourfront Festival Co', 'event_organiser', 'https://example.com', true),
    ('[Sample] NUS Alumni Network',       'network',         null, true),
    ('[Sample] Marina Tech Summit',       'event_organiser', null, true),
    ('[Sample] Orchard Social Club',      'club_or_venue',   null, true),
    ('[Sample] Lion City Bank',           'corporate',       null, true),
    ('[Sample] Youth Council SG',         'government_or_agency', null, true),
    ('[Sample] Tanjong Poly',             'education',       null, true)
  returning id, name
),
tm as (select id, name from public.team_members)
insert into public.leads
  (organisation_id, owner_id, priority, stage, status, source, next_follow_up_date, follow_up_item,
   last_contacted_date, demo_date, estimated_value, notes, is_sample)
select o.id, t.id, v.priority::public.lead_priority, v.stage::public.lead_stage, v.status::public.lead_status,
       v.source, current_date + v.fu, v.item, current_date - v.lc,
       case when v.demo is null then null else current_date + v.demo end,
       v.val, 'Sample lead', true
from (values
  ('[Sample] Harbourfront Festival Co', 'Judy',     'strong',       'demo_pitch',    'active',  'Impart party',      2,  'Send quote',            3,  2,    8000),
  ('[Sample] NUS Alumni Network',       'Shingles', 'strong',       'warm_contact',  'active',  'Intro from Nathan', -1, 'Follow up on deck',     6,  null, 3000),
  ('[Sample] Marina Tech Summit',       'Nathan',   'good_to_know', 'cold_outreach', 'active',  'Cold list',         5,  'Second email',          10, null, null),
  ('[Sample] Orchard Social Club',      'Esther',   'good_to_know', 'warm_contact',  'active',  'Youth Day',         0,  'Book a coffee',         4,  null, 1500),
  ('[Sample] Lion City Bank',           'Judy',     'strong',       'signed',        'active',  'Referral',          14, 'Kick-off planning',     1,  null, 12000),
  ('[Sample] Youth Council SG',         'Vitthal',  'strong',       'cold_outreach', 'active',  'Cold list',         7,  'Find the right person', 12, null, null),
  ('[Sample] Tanjong Poly',             'Xubin',    'good_to_know', 'demo_pitch',    'on_hold', 'Career fair',       30, 'Revisit next term',     20, null, 2000)
) as v(org, owner, priority, stage, status, source, fu, item, lc, demo, val)
join orgs o on o.name = v.org
join tm t on t.name = v.owner;

insert into public.projects
  (name, client_org_id, start_date, end_date, location, status, fee,
   sourced_by_id, project_leader_id, project_manager_id, left_off, is_sample)
select v.name, (select id from public.organisations where name = v.org),
       current_date + v.s, current_date + v.e, v.loc, v.status::public.project_status, v.fee,
       (select id from public.team_members where name = v.src),
       (select id from public.team_members where name = v.lead),
       (select id from public.team_members where name = v.pm),
       v.left_off, true
from (values
  ('[Sample] Lion City Bank staff mixer', '[Sample] Lion City Bank', 18, 18, 'Marina Bay', 'confirmed', 12000,
   'Nathan', 'Judy', 'Esther', 'Venue confirmed. Waiting on their guest list by Friday.'),
  ('[Sample] Harbourfront Festival pilot', '[Sample] Harbourfront Festival Co', 40, 42, 'Harbourfront', 'planning', 8000,
   'Judy', 'Nathan', 'Shingles', 'Sent the proposal. Next: demo with their ops team.'),
  ('[Sample] Youth Day recap', '[Sample] Youth Council SG', -60, -60, 'Padang', 'done', null,
   'Judy', 'Judy', 'Vitthal', 'Impact report shared with the client.')
) as v(name, org, s, e, loc, status, fee, src, lead, pm, left_off);

insert into public.project_links (project_id, label, url, type)
select p.id, v.label, v.url, v.type::public.project_link_type
from (values
  ('[Sample] Youth Day recap', 'Youth Day impact report', 'https://example.com/impact-report', 'impact_report'),
  ('[Sample] Youth Day recap', 'Debrief call (Granola)',   'https://example.com/granola-debrief', 'granola_call'),
  ('[Sample] Lion City Bank staff mixer', 'Kick-off call (Granola)', 'https://example.com/granola-kickoff', 'granola_call')
) as v(project, label, url, type)
join public.projects p on p.name = v.project;
