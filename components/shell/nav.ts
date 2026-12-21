import type { LucideIcon } from "lucide-react";
import {
  CalendarRange,
  FolderKanban,
  LayoutGrid,
  Link2,
  ListChecks,
  Lock,
  PenLine,
  Settings,
  Upload,
  Users,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  ready: boolean; // false = arrives in a later build phase
  phase?: string;
  adminOnly?: boolean;
  mobile?: boolean; // shown in the phone bottom bar
};

export const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutGrid, ready: true, mobile: true },
  { href: "/pipeline", label: "BD pipeline", icon: Users, ready: false, phase: "b", mobile: true },
  { href: "/log", label: "Quick log", icon: PenLine, ready: false, phase: "c", mobile: true },
  { href: "/follow-ups", label: "Follow-ups", icon: ListChecks, ready: false, phase: "f" },
  { href: "/projects", label: "Projects", icon: FolderKanban, ready: false, phase: "g", mobile: true },
  { href: "/calendar", label: "Mega calendar", icon: CalendarRange, ready: false, phase: "2" },
  { href: "/library", label: "cLINK library", icon: Link2, ready: true, mobile: true },
  { href: "/import", label: "Import", icon: Upload, ready: false, phase: "d" },
  { href: "/storage", label: "Storage Box", icon: Lock, ready: false, phase: "g", adminOnly: true },
  { href: "/settings", label: "Settings", icon: Settings, ready: false, phase: "e", adminOnly: true },
];
