import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Anyone can read CRM records; only the team can change them. Row Level Security decides what is allowed.
const COLLECTIONS = ["leads", "projects", "links", "team", "calendar", "todos", "tgtasks", "tgdigests", "todoprefs"];
const PAGE = 1000;
const reply = (body: object, status = 200) =>
  NextResponse.json(body, { status, headers: { "cache-control": "private, no-store" } });

// Says which database the site is pointed at and what kind of key it has, never the key itself.
function setup() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  const address = /^\s*https:\/\/[a-z0-9]+\.supabase\.co[\/a-z0-9]*\s*$/i.test(url) ? url : "not a Supabase project address";
  const kind = key.startsWith("sb_publishable_") ? "publishable" : key.startsWith("sb_secret_") ? "secret" : key.startsWith("eyJ") ? "legacy" : key ? "unrecognised" : "missing";
  return { address, key: kind, keyHasSpaces: key !== key.trim() };
}

async function teamClient() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: reply({ error: "signed_out" }, 401) };
  return { supabase };
}

// A bad address or key can make the database client throw, so report that too instead of an empty error page.
export async function GET() {
  try {
    return await readAll();
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown";
    // Never echo a key that ended up in an error message.
    const safe = message.replace(/(sb_|eyJ)[A-Za-z0-9._-]+/g, "[key]").slice(0, 200);
    return reply({ error: "read_failed", reason: { message: safe }, setup: setup() }, 500);
  }
}

async function readAll() {
  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  const signedIn = Boolean(session?.claims);
  const canEdit = signedIn && (await supabase.rpc("is_team")).data === true;

  const docs: Record<string, Record<string, unknown>> = Object.fromEntries(COLLECTIONS.map((c) => [c, {}]));
  for (let from = 0; ; from += PAGE) {
    const { data, error: failed } = await supabase
      .from("crm_docs").select("collection, id, data")
      .order("collection").order("id").range(from, from + PAGE - 1);
    if (failed) return reply({ error: "read_failed", reason: { code: failed.code, message: failed.message }, setup: setup() }, 500);
    for (const row of data) if (docs[row.collection]) docs[row.collection][row.id] = row.data;
    if (data.length < PAGE) break;
  }
  return reply({ docs, signedIn, canEdit });
}

async function target(request: NextRequest) {
  // A JSON content type can't be sent from another website without the browser asking first.
  if (!request.headers.get("content-type")?.startsWith("application/json")) return null;
  const body = await request.json().catch(() => null);
  if (!body || !COLLECTIONS.includes(body.collection) || !/^[A-Za-z0-9_-]{1,128}$/.test(body.id ?? "")) return null;
  return body as { collection: string; id: string; data?: unknown };
}

export async function PUT(request: NextRequest) {
  const { supabase, error } = await teamClient();
  if (error) return error;
  const body = await target(request);
  if (!body || typeof body.data !== "object" || body.data === null || Array.isArray(body.data)) return reply({ error: "bad_request" }, 400);
  const { error: failed } = await supabase
    .from("crm_docs").upsert({ collection: body.collection, id: body.id, data: body.data });
  return failed ? reply({ error: "write_failed" }, failed.code === "42501" ? 403 : 500) : reply({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const { supabase, error } = await teamClient();
  if (error) return error;
  const body = await target(request);
  if (!body) return reply({ error: "bad_request" }, 400);
  const { error: failed } = await supabase
    .from("crm_docs").delete().eq("collection", body.collection).eq("id", body.id);
  return failed ? reply({ error: "delete_failed" }, 500) : reply({ ok: true });
}
