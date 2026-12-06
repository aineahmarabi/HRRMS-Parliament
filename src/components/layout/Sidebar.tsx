"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3, Building2, CalendarCheck, ClipboardCheck, FolderKanban, History, LayoutDashboard,
  PanelLeftClose, PanelLeftOpen, Settings, ShieldCheck, Users, UserCog, X, type LucideIcon,
} from "lucide-react";
import { MicroStripe } from "@/components/layout/MicroStripe";
import { cn } from "@/lib/utils";

export type NavItem = { key: string; label: string; href: string; icon: string };
export type NavGroup = { label: string; items: NavItem[] };

const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard, trainees: Users, departments: Building2, cohorts: FolderKanban,
  attendance: CalendarCheck, evaluations: ClipboardCheck, reports: BarChart3, users: UserCog, audit: History, settings: Settings, admin: ShieldCheck,
};

export function Sidebar({ groups, emblem }: { groups: NavGroup[]; emblem: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => { setCollapsed(localStorage.getItem("nav-collapsed") === "1"); }, []);
  const toggleCollapsed = () => setCollapsed((c) => { localStorage.setItem("nav-collapsed", c ? "0" : "1"); return !c; });
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    const toggle = () => setOpen((o) => !o);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("toggle-nav", toggle);
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("toggle-nav", toggle); window.removeEventListener("keydown", esc); };
  }, []);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <>
      {open && <div className="no-print fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}
      <nav
        aria-label="Main"
        className={cn(
          "no-print z-50 flex shrink-0 flex-col bg-background transition-[transform,width] duration-200",
          "fixed inset-y-0 left-0 w-64 border-r border-border lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:border-r-0",
          collapsed ? "lg:w-[4.25rem]" : "lg:w-60",
          open ? "translate-x-0 shadow-pop" : "-translate-x-full",
        )}
      >
        <div className={cn("flex items-center gap-2.5 px-4 pb-3 pt-4", collapsed && "lg:justify-center lg:px-0")}>
          {emblem}
          <div className={cn("min-w-0 flex-1 leading-tight", collapsed && "lg:hidden")}>
            <p className="truncate text-[13px] font-semibold tracking-tight">Parliament of Kenya</p>
            <p className="truncate text-[11px] text-muted-foreground">Intern &amp; Attachee System</p>
            <MicroStripe className="mt-1.5 w-9" />
          </div>
          <button type="button" onClick={() => setOpen(false)} className="rounded-md p-1 hover:bg-black/5 lg:hidden" aria-label="Close menu"><X className="h-5 w-5" aria-hidden /></button>
        </div>
        <div className="scroll-thin flex-1 overflow-y-auto px-3 pb-6 pt-2">
          {groups.map((g, gi) => (
            <div key={g.label} role="group" aria-label={g.label}>
              <p className={cn("nav-group-label", gi === 0 && "mt-1", collapsed && "lg:sr-only")}>{g.label}</p>
              {collapsed && gi > 0 && <div aria-hidden className="mx-3 my-2 hidden h-px bg-border lg:block" />}
              <ul className="space-y-0.5">
                {g.items.map((item) => {
                  const Icon = ICONS[item.icon] ?? LayoutDashboard;
                  const active = isActive(item.href);
                  return (
                    <li key={item.href}>
                      <Link href={item.href} aria-current={active ? "page" : undefined}
                        title={collapsed ? item.label : undefined}
                        className={cn("group flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[13px] transition-colors", collapsed && "lg:justify-center lg:px-0 lg:py-2",
                          active ? "bg-surface font-semibold text-foreground shadow-card" : "font-medium text-foreground/75 hover:bg-black/5 hover:text-foreground")}>
                        <Icon className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} aria-hidden />
                        <span className={cn(collapsed && "lg:sr-only")}>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <div className="hidden border-t border-border/70 p-3 lg:block">
          <button type="button" onClick={toggleCollapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-pressed={collapsed}
            className={cn("flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-[13px] text-muted-foreground transition-colors hover:bg-black/5 hover:text-foreground", collapsed && "justify-center px-0")}>
            {collapsed ? <PanelLeftOpen className="h-4 w-4" aria-hidden /> : <><PanelLeftClose className="h-4 w-4" aria-hidden /> Collapse</>}
          </button>
        </div>
      </nav>
    </>
  );
}
