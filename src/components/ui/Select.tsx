"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type Opt = { value: string; label: string };

type Props = {
  name?: string; id?: string; options: readonly Opt[]; defaultValue?: string; value?: string;
  onValueChange?: (v: string) => void; placeholder?: string; invalid?: boolean; size?: "md" | "sm";
  className?: string; "aria-label"?: string; "aria-describedby"?: string;
};

/**
 * Accessible custom listbox. Submits through a hidden input so it works in plain GET filter forms
 * and server actions. Keyboard: Up/Down/Home/End, Enter/Space, Esc, type-ahead.
 */
export function Select({ name, id, options, defaultValue = "", value, onValueChange, placeholder = "Select…", invalid, size = "md", className, ...aria }: Props) {
  const auto = useId();
  const btnId = id ?? auto;
  const listId = `${btnId}-list`;
  const [inner, setInner] = useState(defaultValue);
  const val = value ?? inner;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number; width: number; maxH: number }>({ left: 0, width: 0, maxH: 256 });
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ s: "", t: 0 });
  const selected = options.find((o) => o.value === val);

  const place = useCallback(() => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - 12, above = r.top - 12;
    const up = below < 200 && above > below;
    setPos({ left: r.left, width: r.width, maxH: Math.min(288, up ? above : below), ...(up ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }) });
  }, []);

  const choose = (v: string) => { setInner(v); onValueChange?.(v); setOpen(false); btn.current?.focus(); };
  const openList = () => { place(); setActive(Math.max(0, options.findIndex((o) => o.value === val))); setOpen(true); };

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!btn.current?.contains(e.target as Node) && !list.current?.contains(e.target as Node)) setOpen(false); };
    const close = (e: Event) => { if (!list.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", away);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => { document.removeEventListener("mousedown", away); window.removeEventListener("resize", close); window.removeEventListener("scroll", close, true); };
  }, [open]);

  useEffect(() => { if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" }); }, [active, open]);

  function onKey(e: React.KeyboardEvent) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); openList(); }
      return;
    }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, options.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(options.length - 1); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const o = options[active]; if (o) choose(o.value); }
    else if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
    else if (e.key === "Tab") setOpen(false);
    else if (e.key.length === 1) {
      const now = Date.now(); const t = typed.current;
      t.s = now - t.t > 600 ? e.key.toLowerCase() : t.s + e.key.toLowerCase(); t.t = now;
      const i = options.findIndex((o) => o.label.toLowerCase().startsWith(t.s));
      if (i >= 0) setActive(i);
    }
  }

  return (
    <div className={cn("relative", className)}>
      {name && <input type="hidden" name={name} value={val} />}
      <button
        ref={btn} id={btnId} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
        title={selected?.label} aria-invalid={invalid || undefined} aria-activedescendant={open ? `${btnId}-o${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openList())} onKeyDown={onKey} {...aria}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-lg border bg-surface text-left text-sm transition-colors hover:border-primary/60",
          size === "sm" ? "px-2.5 py-1.5" : "px-3 py-2", invalid ? "border-danger" : "border-border", open && "border-primary",
        )}
      >
        <span className={cn("truncate", !selected || selected.value === "" ? "text-muted-foreground" : "text-foreground")}>{selected?.label ?? placeholder}</span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ul
          ref={list} id={listId} role="listbox" tabIndex={-1}
          style={{ position: "fixed", left: pos.left, minWidth: pos.width, width: "max-content", maxWidth: Math.min(480, window.innerWidth - pos.left - 16), top: pos.top, bottom: pos.bottom, maxHeight: pos.maxH }}
          className="scroll-thin z-[60] overflow-auto rounded-lg border border-border bg-surface py-1 shadow-lg ring-1 ring-black/5"
        >
          {options.map((o, i) => (
            <li
              key={o.value || `__${i}`} id={`${btnId}-o${i}`} role="option" aria-selected={o.value === val}
              onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(o.value)}
              className={cn("flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm", i === active && "bg-primary-soft", o.value === val && "font-medium text-primary")}
            >
              <span className="whitespace-normal break-words">{o.label}</span>{o.value === val && <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Label + Select for server-rendered filter bars (plain GET forms). */
export function FilterSelect({ name, label, options, defaultValue, allLabel = "All", className }: {
  name: string; label: string; options: readonly Opt[]; defaultValue?: string; allLabel?: string | null; className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("min-w-48 flex-1", className)}>
      <label htmlFor={id} className="mb-1 block text-xs font-medium">{label}</label>
      <Select id={id} name={name} size="sm" defaultValue={defaultValue ?? ""} options={allLabel === null ? options : [{ value: "", label: allLabel }, ...options]} />
    </div>
  );
}
