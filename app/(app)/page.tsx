import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CalendarRange, ExternalLink, FileText, Mic } from "lucide-react";
import { getProfile } from "@/lib/auth";
import { getDashboardData, type DashLead } from "@/lib/data/dashboard";
import { STAGES, type StageKey } from "@/lib/stages";
import { cn, daysFromToday, formatDate, safeUrl } from "@/lib/utils";
import { Card, CardTitle } from "@/components/ui/card";
import { PipelineBar, MiniStageBar } from "@/components/dashboard/pipeline-bar";
import { Avatar, PersonTag } from "@/components/dashboard/person-tag";
import { YearGlance, type GlanceItem } from "@/components/dashboard/year-glance";

export const metadata: Metadata = { title: "Dashboard" };

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-SG", { hour: "numeric", hour12: false, timeZone: "Asia/Singapore" }).format(new Date()));
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function dueLabel(days: number) {
  if (days < 0) return `${-days}d overdue`;
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days}d`;
}

export default async function DashboardPage() {
  const [profile, data] = await Promise.all([getProfile(), getDashboardData()]);
  const { today, leads, projects, links, team } = data;
  const firstName = (profile?.full_name ?? "").split(" ")[0] || "team";

  const counts = Object.fromEntries(STAGES.map((s) => [s.key, 0])) as Record<StageKey, number>;
  for (const l of leads) if (l.stage) counts[l.stage] += 1;

  const due = leads
    .filter((l): l is DashLead & { next_follow_up_date: string } => !!l.next_follow_up_date)
    .map((l) => ({ ...l, days: daysFromToday(l.next_follow_up_date) }))
    .filter((l) => l.days <= 7)
    .sort((a, b) => a.days - b.days);
  const overdue = due.filter((l) => l.days < 0).length;

  const upcoming = projects.filter(
    (p) => p.status !== "done" && p.status !== "cancelled" && (!p.end_date || p.end_date >= today),
  );
  const pastWithReports = projects.filter((p) => p.status === "done").slice(-3).reverse();

  const glance: GlanceItem[] = [
    ...projects
      .filter((p) => p.start_date)
      .map((p) => ({ start: p.start_date!, end: p.end_date ?? p.start_date!, kind: "project" as const, title: p.name })),
    ...leads.flatMap((l) => {
      const name = l.organisation?.name ?? l.title ?? "Lead";
      const out: GlanceItem[] = [];
      if (l.next_follow_up_date) out.push({ start: l.next_follow_up_date, end: l.next_follow_up_date, kind: "followup", title: name });
      if (l.demo_date) out.push({ start: l.demo_date, end: l.demo_date, kind: "demo", title: name });
      return out;
    }),
  ];

  const bdTeam = team
    .filter((t) => t.is_bd)
    .map((t) => {
      const mine = leads.filter((l) => l.owner?.id === t.id);
      return {
        ...t,
        active: mine.length,
        dueSoon: due.filter((l) => l.owner?.id === t.id).length,
        signed: mine.filter((l) => l.stage === "signed").length,
      };
    })
    .sort((a, b) => b.active - a.active);

  return (
    <div className="space-y-5">
      {/* Greeting */}
      <section className="pt-1">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {greeting()}, {firstName}
        </h1>
        <p className="mt-2 max-w-2xl text-ink/60">
          {leads.length} active leads, {due.length} follow-ups due this week
          {overdue > 0 && <> ({overdue} overdue)</>} and {upcoming.length} projects coming up.
        </p>
      </section>

      {/* Stat tiles */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Summary">
        {[
          { label: "Active leads", value: leads.length, cls: "bg-butter" },
          { label: "Follow-ups this week", value: due.length, sub: overdue ? `${overdue} overdue` : "none overdue", cls: "bg-blush" },
          { label: "Upcoming projects", value: upcoming.length, cls: "bg-sky" },
          { label: "Signed (active)", value: counts.signed, cls: "bg-sage" },
        ].map((t) => (
          <Card key={t.label} className={cn("p-4 sm:p-5", t.cls)}>
            <p className="text-sm font-medium text-ink/70">{t.label}</p>
            <p className="mt-1 text-4xl font-semibold tracking-tight">{t.value}</p>
            {t.sub && <p className="text-xs text-ink/60">{t.sub}</p>}
          </Card>
        ))}
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-5">
          {/* Project overview */}
          <Card className="bg-night text-cream">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-xl">Project overview</CardTitle>
                <p className="text-sm text-cream/60">The next 12 months at a glance</p>
              </div>
              <span
                className="inline-flex h-11 items-center gap-2 rounded-full bg-highlight px-5 text-sm font-medium text-ink opacity-60"
                title="The full mega calendar arrives with Prompt 2"
              >
                <CalendarRange className="size-4" aria-hidden /> Open mega calendar (soon)
              </span>
            </div>
            <YearGlance today={today} items={glance} />

            <h3 className="mt-6 mb-3 text-sm font-semibold uppercase tracking-wide text-cream/50">Coming up</h3>
            {upcoming.length === 0 ? (
              <p className="text-sm text-cream/60">No upcoming projects yet.</p>
            ) : (
              <ul className="space-y-3">
                {upcoming.map((p) => {
                  const reports = p.links.filter((l) => l.type === "impact_report").length;
                  const calls = p.links.filter((l) => l.type === "granola_call").length;
                  return (
                    <li key={p.id} className="rounded-2xl bg-night-2 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold">{p.name}</p>
                          <p className="text-sm text-cream/60">
                            {p.start_date ? formatDate(p.start_date, { weekday: "short" }) : "Date TBC"}
                            {p.end_date && p.end_date !== p.start_date && ` – ${formatDate(p.end_date)}`}
                            {p.location && ` · ${p.location}`}
                          </p>
                        </div>
                        {p.start_date && (
                          <span className="rounded-full bg-cream/10 px-3 py-1 text-xs">{dueLabel(daysFromToday(p.start_date))}</span>
                        )}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <PersonTag role="sourced" person={p.sourced_by} />
                        <PersonTag role="leader" person={p.leader} />
                        <PersonTag role="manager" person={p.manager} />
                      </div>
                      {p.left_off && (
                        <p className="mt-3 border-l-2 border-highlight pl-3 text-sm text-cream/85">
                          <span className="font-medium text-cream/60">Where we left off: </span>
                          {p.left_off}
                        </p>
                      )}
                      <p className="mt-2 flex gap-4 text-xs text-cream/50">
                        <span className="flex items-center gap-1"><FileText className="size-3.5" aria-hidden /> {reports} impact report{reports === 1 ? "" : "s"}</span>
                        <span className="flex items-center gap-1"><Mic className="size-3.5" aria-hidden /> {calls} Granola call{calls === 1 ? "" : "s"}</span>
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
            {pastWithReports.length > 0 && (
              <p className="mt-4 text-xs text-cream/50">
                Recently finished: {pastWithReports.map((p) => p.name).join(", ")}
              </p>
            )}
          </Card>

          {/* Business Development team */}
          <Card className="bg-white ring-1 ring-ink/5">
            <div className="mb-4 flex items-center justify-between">
              <CardTitle className="text-xl">Business Development team</CardTitle>
              <span className="text-sm text-ink/50">{leads.length} active leads</span>
            </div>
            <PipelineBar counts={counts} />
            <ul className="mt-5 divide-y divide-ink/5">
              {bdTeam.map((m) => (
                <li key={m.id} className="flex items-center gap-3 py-3">
                  <Avatar person={m} />
                  <span className="min-w-0 flex-1 truncate font-medium">{m.name}</span>
                  <span className="w-20 text-right text-sm"><b>{m.active}</b> <span className="text-ink/50">{m.active === 1 ? "lead" : "leads"}</span></span>
                  <span className={cn("w-24 text-right text-sm", m.dueSoon ? "font-semibold" : "text-ink/40")}>
                    {m.dueSoon} due
                  </span>
                  <span className="hidden w-20 text-right text-sm text-ink/50 sm:block">{m.signed} signed</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          <Card className="bg-butter">
            <div className="mb-3 flex items-center justify-between">
              <CardTitle className="text-xl">cLINK library</CardTitle>
              <Link href="/library" className="inline-flex h-10 items-center gap-1 rounded-full bg-ink px-4 text-sm text-cream">
                Open <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </div>
            {links.length === 0 ? (
              <p className="text-sm text-ink/60">No links yet. Add the team&apos;s important links in the library.</p>
            ) : (
              <ul className="space-y-2">
                {links.map((l) => (
                  <li key={l.id}>
                    <a
                      href={safeUrl(l.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-12 items-center gap-3 rounded-2xl bg-white/60 px-4 py-2 hover:bg-white"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{l.label}</span>
                        {l.category && <span className="text-xs text-ink/50">{l.category}</span>}
                      </span>
                      <ExternalLink className="size-4 shrink-0 text-ink/50" aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="bg-white ring-1 ring-ink/5">
            <CardTitle className="mb-3 text-xl">Due this week</CardTitle>
            {due.length === 0 ? (
              <p className="text-sm text-ink/60">Nothing due. Nice.</p>
            ) : (
              <ol className="space-y-2">
                {due.map((l) => (
                  <li key={l.id} className={cn("rounded-2xl p-3", l.days < 0 ? "bg-blush/50" : l.days === 0 ? "bg-butter/50" : "bg-sand")}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{l.organisation?.name ?? l.title}</span>
                      <span className="shrink-0 text-xs font-semibold">{dueLabel(l.days)}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-sm text-ink/60">
                      <span className="truncate">{l.follow_up_item ?? "Follow up"}{l.owner && ` · ${l.owner.name}`}</span>
                      <MiniStageBar stage={l.stage} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
