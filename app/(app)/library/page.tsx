import type { Metadata } from "next";
import { ExternalLink, KeyRound, Pin, PinOff, Trash2 } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { safeUrl } from "@/lib/utils";
import { Card, CardTitle } from "@/components/ui/card";
import { AddLinkForm } from "./add-link-form";
import { deleteLink, togglePin } from "./actions";

export const metadata: Metadata = { title: "cLINK library" };

type Row = { id: string; label: string; url: string; category: string | null; access_note: string | null; pinned: boolean };

export default async function LibraryPage({ searchParams }: PageProps<"/library">) {
  const profile = await requireProfile();
  const isAdmin = profile.role === "admin";
  const q = String((await searchParams).q ?? "").trim();

  const supabase = await createClient();
  let query = supabase
    .from("library_links")
    .select("id, label, url, category, access_note, pinned")
    .order("pinned", { ascending: false })
    .order("category", { nullsFirst: false })
    .order("sort_order")
    .order("label");
  if (q) {
    const term = q.replace(/[%,()]/g, " ");
    query = query.or(`label.ilike.%${term}%,category.ilike.%${term}%`);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Row[];

  const groups = new Map<string, Row[]>();
  for (const r of rows) {
    const key = r.pinned ? "Pinned" : r.category || "Other";
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }

  return (
    <div className="space-y-5">
      <header className="pt-1">
        <h1 className="text-3xl font-semibold tracking-tight">cLINK library</h1>
        <p className="mt-1 text-ink/60">The team&apos;s important links in one place. Logins stay in your password manager; note where they live.</p>
      </header>

      <form className="max-w-md" role="search">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search links"
          className="h-12 w-full rounded-full bg-white px-5 ring-1 ring-ink/10 focus:outline-none focus:ring-2 focus:ring-ink"
        />
      </form>

      {rows.length === 0 && <p className="text-ink/60">{q ? "No links match." : "No links yet."}</p>}

      <div className="grid gap-5 lg:grid-cols-2">
        {[...groups.entries()].map(([group, items]) => (
          <Card key={group} className={group === "Pinned" ? "bg-butter" : "bg-white ring-1 ring-ink/5"}>
            <CardTitle className="mb-3">{group}</CardTitle>
            <ul className="space-y-2">
              {items.map((l) => (
                <li key={l.id} className="flex items-center gap-2 rounded-2xl bg-cream/70 p-2 pl-4">
                  <a href={safeUrl(l.url)} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 py-1">
                    <span className="flex items-center gap-2 font-medium">
                      <span className="truncate">{l.label}</span>
                      <ExternalLink className="size-3.5 shrink-0 text-ink/40" aria-hidden />
                    </span>
                    {l.access_note && (
                      <span className="mt-0.5 flex items-center gap-1 text-xs text-ink/55">
                        <KeyRound className="size-3" aria-hidden /> {l.access_note}
                      </span>
                    )}
                  </a>
                  <form action={togglePin.bind(null, l.id, !l.pinned)}>
                    <button className="inline-flex size-11 items-center justify-center rounded-full hover:bg-ink/5" aria-label={l.pinned ? "Unpin" : "Pin to dashboard"}>
                      {l.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
                    </button>
                  </form>
                  {isAdmin && (
                    <form action={deleteLink.bind(null, l.id)}>
                      <button className="inline-flex size-11 items-center justify-center rounded-full text-[#B3261E] hover:bg-[#B3261E]/10" aria-label={`Delete ${l.label}`}>
                        <Trash2 className="size-4" />
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <Card className="bg-white ring-1 ring-ink/5">
        <CardTitle className="mb-4">Add a link</CardTitle>
        <AddLinkForm />
      </Card>
    </div>
  );
}
