"use client";

import { useActionState, useEffect, useRef } from "react";
import { addLink, type LinkState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function AddLinkForm() {
  const [state, action, pending] = useActionState<LinkState, FormData>(addLink, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="grid gap-3 sm:grid-cols-2">
      <div>
        <Label htmlFor="label">Name</Label>
        <Input id="label" name="label" placeholder="e.g. Brand kit" required />
      </div>
      <div>
        <Label htmlFor="url">Link</Label>
        <Input id="url" name="url" type="url" placeholder="https://" required />
      </div>
      <div>
        <Label htmlFor="category">Category (optional)</Label>
        <Input id="category" name="category" placeholder="e.g. Pitch, Templates, Tools" />
      </div>
      <div>
        <Label htmlFor="access_note">Where the login lives (optional)</Label>
        <Input id="access_note" name="access_note" placeholder="e.g. 1Password > Clink Shared" />
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Add link"}</Button>
        {state.error && <p role="alert" className="text-sm text-[#B3261E]">{state.error}</p>}
        {state.ok && <p className="text-sm text-ink/60">Saved.</p>}
      </div>
    </form>
  );
}
