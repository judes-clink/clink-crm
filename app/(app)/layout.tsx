import { Suspense } from "react";
import { requireProfile } from "@/lib/auth";
import { MobileNav, Sidebar } from "@/components/shell/sidebar";
import { signOut } from "@/app/login/actions";

async function AuthedShell({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  const name = profile.full_name || profile.email || "Team";

  return (
    <div className="mx-auto flex max-w-[1500px] gap-5 p-3 sm:p-4">
      <Sidebar isAdmin={profile.role === "admin"} name={name} />
      <div className="min-w-0 flex-1 pb-28 lg:pb-4">
        <header className="mb-4 flex items-center justify-between lg:hidden">
          <span className="text-2xl font-bold tracking-tight">
            Clink<span className="text-[#E69F00]">!</span>
          </span>
          <form action={signOut}>
            <button className="h-11 rounded-full px-4 text-sm ring-1 ring-ink/10">Log out</button>
          </form>
        </header>
        {children}
      </div>
      <MobileNav />
    </div>
  );
}

function ShellSkeleton() {
  return (
    <div className="mx-auto flex max-w-[1500px] gap-5 p-3 sm:p-4" aria-busy="true">
      <div className="sticky top-4 hidden h-[calc(100dvh-2rem)] w-60 shrink-0 rounded-3xl bg-night lg:block" />
      <div className="flex-1 space-y-5 pt-1">
        <div className="h-10 w-72 animate-pulse rounded-2xl bg-sand" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-3xl bg-sand" />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-3xl bg-sand" />
      </div>
    </div>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AuthedShell>{children}</AuthedShell>
    </Suspense>
  );
}
