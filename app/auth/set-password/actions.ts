"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type PwState = { error?: string };

export async function setPassword(_prev: PwState, formData: FormData): Promise<PwState> {
  const password = String(formData.get("password") ?? "");
  if (password.length < 10) return { error: "Use at least 10 characters." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "Couldn't save the password. Open the invite link again." };
  redirect("/");
}
