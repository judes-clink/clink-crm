import { cn } from "@/lib/utils";

const ROLE_STYLE = {
  sourced: "bg-sky",
  leader: "bg-butter",
  manager: "bg-blush",
} as const;

const ROLE_LABEL = { sourced: "Sourced", leader: "Lead", manager: "PM" } as const;

export function PersonTag({
  role,
  person,
}: {
  role: keyof typeof ROLE_STYLE;
  person: { name: string } | null;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs",
        person ? `${ROLE_STYLE[role]} text-ink` : "border border-dashed border-current opacity-60",
      )}
    >
      <span className="font-medium opacity-70">{ROLE_LABEL[role]}</span>
      <span className="font-semibold">{person?.name ?? "unassigned"}</span>
    </span>
  );
}

export function Avatar({ person, className }: { person: { name: string; initials: string | null }; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-cream",
        className,
      )}
      title={person.name}
    >
      {person.initials ?? person.name.slice(0, 2).toUpperCase()}
    </span>
  );
}
