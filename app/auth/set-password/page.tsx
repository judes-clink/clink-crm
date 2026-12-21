"use client";

import { useActionState } from "react";
import { setPassword, type PwState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function SetPasswordPage() {
  const [state, action, pending] = useActionState<PwState, FormData>(setPassword, {});
  return (
    <main className="flex min-h-dvh items-center justify-center p-5">
      <form action={action} className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-6 ring-1 ring-ink/5">
        <h1 className="text-xl font-semibold">Choose your password</h1>
        <div>
          <Label htmlFor="password">New password</Label>
          <Input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required />
        </div>
        {state.error && <p role="alert" className="text-sm text-[#B3261E]">{state.error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          Save and continue
        </Button>
      </form>
    </main>
  );
}
