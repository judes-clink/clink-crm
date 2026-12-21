"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { NAV } from "./nav";
import { cn } from "@/lib/utils";
import { signOut } from "@/app/login/actions";

export function Sidebar({ isAdmin, name }: { isAdmin: boolean; name: string }) {
  const path = usePathname();
  const items = NAV.filter((n) => !n.adminOnly || isAdmin);

  return (
    <aside className="sticky top-4 hidden h-[calc(100dvh-2rem)] w-60 shrink-0 flex-col rounded-3xl bg-night p-5 text-cream lg:flex">
      <Link href="/" className="px-2 text-3xl font-bold tracking-tight">
        Clink<span className="text-[#E69F00]">!</span>
      </Link>
      <nav className="mt-8 flex-1 space-y-1" aria-label="Main">
        {items.map(({ href, label, icon: Icon, ready, phase }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          if (!ready) {
            return (
              <span
                key={href}
                className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm text-cream/35"
                title={`Arrives in build phase ${phase}`}
              >
                <Icon className="size-4" aria-hidden />
                {label}
                <span className="ml-auto rounded-full bg-cream/10 px-2 py-0.5 text-[10px] uppercase tracking-wide">
                  soon
                </span>
              </span>
            );
          }
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition-colors",
                active ? "bg-highlight font-medium text-ink" : "text-cream/80 hover:bg-cream/10",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-cream/10 pt-4">
        <p className="truncate px-3 text-sm text-cream/60">{name}</p>
        <form action={signOut}>
          <button className="mt-1 flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm text-cream/80 hover:bg-cream/10">
            <LogOut className="size-4" aria-hidden /> Log out
          </button>
        </form>
      </div>
    </aside>
  );
}

export function MobileNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-3 bottom-3 z-20 flex justify-around rounded-3xl bg-night px-2 py-2 text-cream shadow-lg lg:hidden"
    >
      {NAV.filter((n) => n.mobile).map(({ href, label, icon: Icon, ready }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        const inner = (
          <>
            <Icon className="size-5" aria-hidden />
            <span className="text-[10px]">{label.replace("cLINK ", "")}</span>
          </>
        );
        return ready ? (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-w-14 flex-col items-center gap-1 rounded-2xl px-2 py-1.5",
              active ? "bg-highlight text-ink" : "text-cream/80",
            )}
          >
            {inner}
          </Link>
        ) : (
          <span key={href} className="flex min-w-14 flex-col items-center gap-1 px-2 py-1.5 text-cream/30">
            {inner}
          </span>
        );
      })}
    </nav>
  );
}
