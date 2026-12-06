"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, KeyRound, LogOut, Menu } from "lucide-react";
import { logoutAction } from "@/server/actions/auth";

export function MobileMenuButton() {
  return (
    <button type="button" aria-label="Open menu" onClick={() => window.dispatchEvent(new Event("toggle-nav"))}
      className="-ml-1 rounded-lg p-2 hover:bg-black/5 lg:hidden"><Menu className="h-5 w-5" aria-hidden /></button>
  );
}

export function UserMenu({ name, role, department, email }: { name: string; role: string; department?: string | null; email: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 transition-colors hover:bg-black/5">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{initials}</span>
        <span className="hidden text-left text-xs leading-tight sm:block"><span className="block font-medium">{name}</span><span className="block text-muted-foreground">{role}</span></span>
        <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-xl bg-surface text-foreground shadow-pop">
          <div className="border-b border-border bg-muted px-4 py-3">
            <p className="text-sm font-semibold">{name}</p>
            <p className="text-xs text-muted-foreground">{email}</p>
            <p className="mt-1 text-xs text-primary">{role}{department ? ` · ${department}` : ""}</p>
          </div>
          <Link role="menuitem" href="/change-password" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-primary-soft"><KeyRound className="h-4 w-4 text-muted-foreground" aria-hidden /> Change password</Link>
          <form action={logoutAction}><button role="menuitem" type="submit" className="flex w-full items-center gap-2 border-t border-border px-4 py-2.5 text-left text-sm text-accent hover:bg-accent-soft"><LogOut className="h-4 w-4" aria-hidden /> Sign out</button></form>
        </div>
      )}
    </div>
  );
}
