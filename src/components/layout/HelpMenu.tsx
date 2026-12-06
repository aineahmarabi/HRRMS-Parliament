"use client";

import { useEffect, useRef, useState } from "react";
import { CircleHelp } from "lucide-react";

const KEYS: [string, string][] = [["Ctrl K", "Search any trainee"], ["Esc", "Close dialogs and menus"], ["↑ ↓ Enter", "Move through and open results"], ["Tab", "Move between controls"]];

export function HelpMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label="Keyboard shortcuts" aria-expanded={open} onClick={() => setOpen(!open)} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-black/5 hover:text-foreground">
        <CircleHelp className="h-[18px] w-[18px]" aria-hidden />
      </button>
      {open && (
        <div role="dialog" aria-label="Keyboard shortcuts" className="absolute right-0 z-50 mt-2 w-72 rounded-xl bg-surface p-4 shadow-pop">
          <p className="text-sm font-semibold">Keyboard shortcuts</p>
          <dl className="mt-3 space-y-2.5">
            {KEYS.map(([k, d]) => (
              <div key={k} className="flex items-center justify-between gap-3 text-[13px]"><dt className="text-muted-foreground">{d}</dt><dd><kbd className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px]">{k}</kbd></dd></div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
