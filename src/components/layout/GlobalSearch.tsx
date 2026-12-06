"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ArrowRight, CornerDownLeft, Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { STATUS_LABEL, TYPE_LABEL } from "@/lib/constants";

type Hit = { id: string; name: string; institution: string; refNo: string | null; department: string | null; status: keyof typeof STATUS_LABEL | null; type: keyof typeof TYPE_LABEL | null };

function Highlight({ text, q }: { text: string; q: string }) {
  const words = q.trim().split(/\s+/).filter((w) => w.length > 1).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return <>{text}</>;
  return <>{text.split(new RegExp(`(${words.join("|")})`, "ig")).map((part, i) => (i % 2 ? <mark key={i} className="rounded-sm bg-gold/30 px-0.5 text-inherit">{part}</mark> : part))}</>;
}

export function GlobalSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const trimmed = q.trim();
  const searched = trimmed.length >= 2;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
      else if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) { setTimeout(() => input.current?.focus(), 0); document.body.style.overflow = "hidden"; }
    else { setQ(""); setHits([]); setTotal(0); document.body.style.overflow = ""; }
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    if (!searched) { setHits([]); setTotal(0); setLoading(false); return; }
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { signal: ctrl.signal });
        if (res.ok) { const j = (await res.json()) as { results: Hit[]; total: number }; setHits(j.results); setTotal(j.total); setActive(0); }
        setLoading(false);
      } catch { /* aborted */ }
    }, 180);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [trimmed, searched]);

  const go = (h: Hit) => { setOpen(false); router.push(`/trainees/${h.id}`); };
  const viewAll = () => { setOpen(false); router.push(`/trainees?q=${encodeURIComponent(trimmed)}`); };
  const rows = hits.length + (total > hits.length ? 1 : 0);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Search trainees (Control K)"
        className="group flex w-9 items-center gap-2.5 rounded-lg bg-surface px-2.5 py-1.5 text-[13px] text-muted-foreground shadow-card transition-shadow hover:shadow-pop sm:w-full sm:max-w-md">
        <Search className="h-4 w-4 shrink-0" aria-hidden />
        <span className="hidden flex-1 truncate text-left sm:inline">Search trainees, ref. no., ID…</span>
        <kbd className="hidden rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px] sm:inline">Ctrl K</kbd>
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/40 p-4 pt-[12vh] backdrop-blur-sm" onMouseDown={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="Search trainees" onMouseDown={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-surface shadow-2xl ring-1 ring-black/5">
            <div className="flex items-center gap-3 border-b border-border px-5">
              {loading ? <Loader2 className="h-5 w-5 shrink-0 animate-spin text-primary" aria-hidden /> : <Search className="h-5 w-5 shrink-0 text-primary" aria-hidden />}
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} role="combobox" aria-expanded={hits.length > 0} aria-controls="gs-list" aria-autocomplete="list"
                aria-activedescendant={hits.length ? `gs-${active}` : undefined} aria-label="Search query" autoComplete="off" spellCheck={false}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, rows - 1)); }
                  else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
                  else if (e.key === "Enter") { e.preventDefault(); if (active < hits.length && hits[active]) go(hits[active]); else if (trimmed) viewAll(); }
                }}
                placeholder="Search by name, reference no., ID number, phone, email or institution"
                className="h-14 w-full bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground/70 focus-visible:ring-0 focus-visible:ring-offset-0" />
              {q ? <button type="button" onClick={() => { setQ(""); input.current?.focus(); }} aria-label="Clear search" className="rounded p-1 text-muted-foreground hover:bg-muted"><X className="h-4 w-4" aria-hidden /></button>
                : <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">Esc</kbd>}
            </div>

            <div className="scroll-thin max-h-[26rem] overflow-y-auto">
              {!searched && (
                <div className="px-5 py-8 text-center">
                  <p className="text-base text-primary">Find any intern or attachee</p>
                  <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">Type at least two characters. Results are limited to the records you are authorised to view.</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
                    {["Name", "PARL/INT/2027/0001", "ID number", "Phone", "Institution"].map((t) => <span key={t} className="rounded-full border border-border bg-muted px-2.5 py-1">{t}</span>)}
                  </div>
                </div>
              )}
              {searched && !loading && hits.length === 0 && (
                <div className="px-5 py-10 text-center"><p className="font-medium">No matching trainees</p><p className="mt-1 text-sm text-muted-foreground">Check the spelling or try a reference number or ID.</p></div>
              )}
              {hits.length > 0 && (
                <ul id="gs-list" role="listbox" aria-label="Results" className="p-2">
                  <li role="presentation" className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Trainees · {total} match{total === 1 ? "" : "es"}</li>
                  {hits.map((h, i) => (
                    <li key={h.id} id={`gs-${i}`} role="option" aria-selected={i === active}>
                      <button type="button" onClick={() => go(h)} onMouseEnter={() => setActive(i)}
                        className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left", i === active ? "bg-primary-soft" : "")}>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                          {h.name.split(" ").filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium"><Highlight text={h.name} q={trimmed} /></span>
                          <span className="block truncate text-xs text-muted-foreground">
                            <span className="font-mono"><Highlight text={h.refNo ?? "—"} q={trimmed} /></span> · {h.department ?? "No placement"} · <Highlight text={h.institution} q={trimmed} />
                          </span>
                        </span>
                        <span className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
                          {h.type && <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase", h.type === "INTERN" ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground")}>{TYPE_LABEL[h.type]}</span>}
                          {h.status && <span className="text-[11px] text-muted-foreground">{STATUS_LABEL[h.status]}</span>}
                        </span>
                        <ArrowRight className={cn("h-4 w-4 shrink-0 text-primary transition-opacity", i === active ? "opacity-100" : "opacity-0")} aria-hidden />
                      </button>
                    </li>
                  ))}
                  {total > hits.length && (
                    <li role="option" aria-selected={active === hits.length} id={`gs-${hits.length}`}>
                      <button type="button" onClick={viewAll} onMouseEnter={() => setActive(hits.length)}
                        className={cn("mt-1 flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-primary", active === hits.length && "bg-primary-soft")}>
                        View all {total} results in the register <ArrowRight className="h-4 w-4" aria-hidden />
                      </button>
                    </li>
                  )}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-border bg-muted/60 px-5 py-2.5 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-4">
                <span className="flex items-center gap-1"><kbd className="rounded border border-border bg-surface px-1">↑</kbd><kbd className="rounded border border-border bg-surface px-1">↓</kbd> navigate</span>
                <span className="flex items-center gap-1"><kbd className="rounded border border-border bg-surface px-1"><CornerDownLeft className="inline h-3 w-3" aria-hidden /></kbd> open</span>
              </span>
              <span>Every search is limited to your access</span>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
