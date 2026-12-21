import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-5">
      <div className="w-full max-w-sm">
        <div className="mb-8">
          <p className="text-4xl font-bold tracking-tight">
            Clink<span className="text-[#E69F00]">!</span>
          </p>
          <p className="mt-2 text-ink/60">Team CRM. Accounts are created by an admin; there is no public sign-up.</p>
        </div>
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink/5">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
