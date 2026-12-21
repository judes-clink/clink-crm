import { STAGES, type StageKey } from "@/lib/stages";

/** One long bar split into the 4 stages, sized by number of active leads. */
export function PipelineBar({ counts }: { counts: Record<StageKey, number> }) {
  const total = STAGES.reduce((n, s) => n + counts[s.key], 0);
  return (
    <div>
      <div
        className="flex h-12 w-full overflow-hidden rounded-2xl bg-ink/5"
        role="img"
        aria-label={STAGES.map((s) => `${s.label}: ${counts[s.key]}`).join(", ")}
      >
        {total === 0 ? (
          <span className="m-auto text-sm text-ink/50">No active leads yet</span>
        ) : (
          STAGES.map((s) =>
            counts[s.key] > 0 ? (
              <div
                key={s.key}
                className="flex min-w-10 items-center justify-center border-r-2 border-white text-base font-semibold text-ink last:border-r-0"
                style={{ flexGrow: counts[s.key], backgroundColor: s.color }}
              >
                {counts[s.key]}
              </div>
            ) : null,
          )
        )}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-4">
        {STAGES.map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: s.color }} aria-hidden />
            <span className="text-ink/70">
              {s.n}. {s.label}
            </span>
            <span className="ml-auto font-semibold sm:ml-0">{counts[s.key]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Mini version for a single lead: current stage highlighted. */
export function MiniStageBar({ stage }: { stage: StageKey | null }) {
  const idx = STAGES.findIndex((s) => s.key === stage);
  return (
    <div className="flex h-2 w-20 gap-0.5" aria-label={stage ? `Stage ${idx + 1}` : "No stage"}>
      {STAGES.map((s, i) => (
        <span
          key={s.key}
          className="flex-1 rounded-full"
          style={{ backgroundColor: i <= idx ? s.color : "rgb(21 21 21 / 0.1)", opacity: i === idx ? 1 : i < idx ? 0.45 : 1 }}
        />
      ))}
    </div>
  );
}
