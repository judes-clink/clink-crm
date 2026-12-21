"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireProfile } from "@/lib/auth";

export type LinkState = { error?: string; ok?: boolean };

// Refuse anything that looks like a password being pasted into the library.
const PASSWORDISH = /(password|passwd|pwd|passcode|pin)\s*[:=]\s*\S+/i;

export async function addLink(_prev: LinkState, formData: FormData): Promise<LinkState> {
  await requireProfile();
  const label = String(formData.get("label") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim() || null;
  const accessNote = String(formData.get("access_note") ?? "").trim() || null;

  if (!label || !url) return { error: "Add a name and a link." };
  if (!/^https?:\/\//i.test(url)) return { error: "The link must start with https://" };
  if (accessNote && PASSWORDISH.test(accessNote))
    return { error: "Don't store passwords here. Say where the login lives instead, e.g. \"in 1Password > Clink Shared\"." };

  const supabase = await createClient();
  const { error } = await supabase.from("library_links").insert({ label, url, category, access_note: accessNote });
  if (error) return { error: "Couldn't save the link." };
  revalidatePath("/library");
  revalidatePath("/");
  return { ok: true };
}

export async function togglePin(id: string, pinned: boolean) {
  await requireProfile();
  const supabase = await createClient();
  await supabase.from("library_links").update({ pinned }).eq("id", id);
  revalidatePath("/library");
  revalidatePath("/");
}

export async function deleteLink(id: string) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from("library_links").delete().eq("id", id);
  revalidatePath("/library");
  revalidatePath("/");
}
