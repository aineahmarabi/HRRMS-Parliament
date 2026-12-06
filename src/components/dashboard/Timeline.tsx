"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";

export type TimelineEvent = { kind: "start" | "end"; name: string; traineeId: string; dept: string };
export type TimelineDay = { iso: string; dow: string; day: number; month: string; weekend: boolean; today: boolean; events: TimelineEvent[] };

/** 30-day strip. Days with events are focusable; selecting one lists the people involved. */
export function Timeline({ days }: { days: TimelineDay[] }) {
  const firstWith = days.find((d) => d.events.length)?.iso ?? null;
  const [sel, setSel] = useState<string | null>(firstWith);
  const cur = days.find((d) => d.iso === sel);
  return (
    <div>
      <div className="mb-3 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full bg-primary" />Placement starts</span>
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full bg-accent" />Placement ends</span>
      </div>
      <div className="scroll-thin -mx-1 overflow-x-auto px-1 pb-2">
        <ol className="grid min-w-[44rem] grid-cols-[repeat(30,minmax(0,1fr))] gap-1">
          {days.map((d, i) => {
            const starts = d.events.filter((e) => e.kind === "start").length, ends = d.events.length - starts;
            const has = d.events.length > 0;
            return (
              <li key={d.iso}>
                <button type="button" disabled={!has} onClick={() => setSel(d.iso)} aria-pressed={sel === d.iso}
                  aria-label={`${d.day} ${d.month}: ${starts} start${starts === 1 ? "" : "s"}, ${ends} end${ends === 1 ? "" : "s"}`}
                  className={cn("flex w-full flex-col items-center gap-1 rounded-lg py-1.5 transition-colors",
                    has ? "hover:bg-muted" : "cursor-default", sel === d.iso && has && "bg-primary-soft", d.today && "ring-1 ring-gold")}>
                  <span className={cn("text-[10px] uppercase", d.weekend ? "text-muted-foreground/60" : "text-muted-foreground")}>{d.dow}</span>
                  <span className={cn("text-xs tabular-nums", d.today ? "font-semibold" : d.weekend ? "text-muted-foreground/60" : "")}>{d.day}</span>
                  <span className="flex h-2 items-center gap-0.5">{starts > 0 && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}{ends > 0 && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}</span>
                </button>
                {(i === 0 || d.day === 1) && <p className="mt-1 text-center text-[10px] font-medium text-muted-foreground">{d.month}</p>}
              </li>
            );
          })}
        </ol>
      </div>
      <div aria-live="polite" className="mt-3 min-h-10 border-t border-border/70 pt-3 text-[13px]">
        {cur ? (
          <ul className="grid gap-x-8 gap-y-1.5 sm:grid-cols-2">
            {cur.events.map((e, i) => (
              <li key={i} className="flex items-center gap-2">
                <span aria-hidden className={cn("h-1.5 w-1.5 shrink-0 rounded-full", e.kind === "start" ? "bg-primary" : "bg-accent")} />
                <Link href={`/trainees/${e.traineeId}`} className="truncate font-medium hover:text-primary hover:underline">{e.name}</Link>
                <span className="truncate text-xs text-muted-foreground">{e.kind === "start" ? "starts" : "ends"} · {e.dept}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-muted-foreground">Nothing starts or ends in the next 30 days.</p>}
      </div>
    </div>
  );
}
