import { cn } from "@/lib/utils";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type GlanceItem = { start: string; end: string; kind: "project" | "followup" | "demo"; title: string };

/**
 * A compact "year at a glance": the next 12 months (starting this month) as rows, by 31 day columns.
 * Weekends are shaded, today is ringed, project days glow, follow-ups and demos are dots.
 */
export function YearGlance({ today, items }: { today: string; items: GlanceItem[] }) {
  const startYear = Number(today.slice(0, 4));
  const startMonth = Number(today.slice(5, 7)) - 1;
  const rows = Array.from({ length: 12 }, (_, i) => {
    const m = startMonth + i;
    return { year: startYear + Math.floor(m / 12), month: m % 12 };
  });
  const byDay = new Map<string, { project?: string; followup?: string; demo?: string }>();
  for (const it of items) {
    const start = Date.parse(`${it.start}T00:00:00Z`);
    const end = Date.parse(`${it.end}T00:00:00Z`);
    for (let t = start; t <= end && t - start < 366 * 864e5; t += 864e5) {
      const key = new Date(t).toISOString().slice(0, 10);
      const cur = byDay.get(key) ?? {};
      cur[it.kind] = cur[it.kind] ? `${cur[it.kind]}, ${it.title}` : it.title;
      byDay.set(key, cur);
    }
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-separate border-spacing-[3px] text-[10px]">
        <caption className="sr-only">The next 12 months at a glance</caption>
        <tbody>
          {rows.map(({ year, month: mi }) => {
            const m = MONTHS[mi];
            const daysInMonth = new Date(Date.UTC(year, mi + 1, 0)).getUTCDate();
            return (
              <tr key={`${year}-${mi}`}>
                <th scope="row" className="w-12 pr-1 text-left font-medium whitespace-nowrap text-cream/60">
                  {m}
                  {mi === 0 && <span className="ml-1 text-cream/35">{String(year).slice(2)}</span>}
                </th>
                {Array.from({ length: 31 }, (_, d) => {
                  if (d >= daysInMonth) return <td key={d} />;
                  const date = new Date(Date.UTC(year, mi, d + 1));
                  const key = date.toISOString().slice(0, 10);
                  const dow = date.getUTCDay();
                  const info = byDay.get(key);
                  const title = [key, info?.project, info?.demo && `Demo: ${info.demo}`, info?.followup && `Follow-up: ${info.followup}`]
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <td
                      key={d}
                      title={title}
                      className={cn(
                        "relative h-4 rounded-[4px]",
                        info?.project ? "bg-highlight" : dow === 0 || dow === 6 ? "bg-cream/[0.04]" : "bg-cream/[0.11]",
                        key === today && "outline-2 outline-offset-1 outline-cream",
                      )}
                    >
                      {(info?.followup || info?.demo) && (
                        <span
                          className={cn(
                            "absolute inset-0 m-auto size-1.5 rounded-full",
                            info.demo ? "bg-[#CC79A7]" : "bg-[#E69F00]",
                          )}
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-cream/70">
        <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-highlight" /> Project / event</span>
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#CC79A7]" /> Demo</span>
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#E69F00]" /> Follow-up due</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded outline-2 outline-cream" /> Today</span>
      </div>
    </div>
  );
}
