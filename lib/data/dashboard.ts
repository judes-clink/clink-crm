import { createClient } from "@/lib/supabase/server";
import { todaySG } from "@/lib/utils";
import type { StageKey } from "@/lib/stages";

type Person = { id: string; name: string; initials: string | null } | null;

export type DashLead = {
  id: string;
  title: string | null;
  stage: StageKey | null;
  priority: "strong" | "good_to_know" | null;
  next_follow_up_date: string | null;
  follow_up_item: string | null;
  demo_date: string | null;
  organisation: { name: string } | null;
  owner: Person;
};

export type DashProject = {
  id: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  location: string | null;
  status: string;
  left_off: string | null;
  left_off_updated_at: string | null;
  sourced_by: Person;
  leader: Person;
  manager: Person;
  links: { type: string }[];
};

export type DashLink = { id: string; label: string; url: string; category: string | null; access_note: string | null };

export type TeamMember = { id: string; name: string; initials: string | null; is_bd: boolean };

export async function getDashboardData() {
  const supabase = await createClient();
  const today = todaySG();
  const year = today.slice(0, 4);

  const person = "id, name, initials";
  const [leads, projects, links, team] = await Promise.all([
    supabase
      .from("leads")
      .select(
        `id, title, stage, priority, next_follow_up_date, follow_up_item, demo_date,
         organisation:organisations(name), owner:team_members(${person})`,
      )
      .eq("status", "active"),
    supabase
      .from("projects")
      .select(
        `id, name, start_date, end_date, location, status, left_off, left_off_updated_at,
         sourced_by:team_members!projects_sourced_by_id_fkey(${person}),
         leader:team_members!projects_project_leader_id_fkey(${person}),
         manager:team_members!projects_project_manager_id_fkey(${person}),
         links:project_links(type)`,
      )
      .or(`end_date.gte.${year}-01-01,start_date.gte.${year}-01-01,start_date.is.null`)
      .order("start_date", { ascending: true, nullsFirst: false }),
    supabase
      .from("library_links")
      .select("id, label, url, category, access_note")
      .order("pinned", { ascending: false })
      .order("sort_order")
      .limit(6),
    supabase.from("team_members").select("id, name, initials, is_bd").eq("active", true).order("name"),
  ]);

  const error = leads.error ?? projects.error ?? links.error ?? team.error;
  if (error) throw new Error(`Couldn't load the dashboard: ${error.message}`);

  return {
    today,
    leads: (leads.data ?? []) as unknown as DashLead[],
    projects: (projects.data ?? []) as unknown as DashProject[],
    links: (links.data ?? []) as DashLink[],
    team: (team.data ?? []) as TeamMember[],
  };
}
