import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const SGT = "Asia/Singapore";

/** Today's date (YYYY-MM-DD) in Singapore time. */
export function todaySG(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: SGT }).format(new Date());
}

export function formatDate(d: string | null | undefined, opts?: Intl.DateTimeFormatOptions) {
  if (!d) return "";
  return new Intl.DateTimeFormat("en-SG", { day: "numeric", month: "short", ...opts, timeZone: "UTC" }).format(
    new Date(`${d}T00:00:00Z`),
  );
}

/** Whole days from today (SGT) to the given date. Negative = overdue. */
export function daysFromToday(d: string): number {
  const a = Date.parse(`${todaySG()}T00:00:00Z`);
  const b = Date.parse(`${d}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

/** Only allow http(s) links to be rendered as hrefs. */
export function safeUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  return /^https?:\/\//i.test(url) ? url : undefined;
}
