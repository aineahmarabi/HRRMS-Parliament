import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-lg bg-black/[0.06]", className)} />;
}

/* Layout-accurate placeholders: each mirrors a real page shape so nothing jumps when data arrives. */
const Wrap = ({ children }: { children: React.ReactNode }) => <div role="status" aria-busy="true" aria-label="Loading">{children}<span className="sr-only">Loading…</span></div>;

export function SkPage({ children }: { children: React.ReactNode }) { return <Wrap>{children}</Wrap>; }

export function SkPageHeader({ crumbs = 2, description = true, actions = 0 }: { crumbs?: number; description?: boolean; actions?: number }) {
  return (
    <div className="mb-5">
      <div className="mb-2 flex items-center gap-2">{Array.from({ length: crumbs }, (_, i) => <Skeleton key={i} className="h-3 w-20" />)}</div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2"><Skeleton className="h-7 w-64" />{description && <Skeleton className="h-4 w-96 max-w-full" />}</div>
        {actions > 0 && <div className="flex gap-2">{Array.from({ length: actions }, (_, i) => <Skeleton key={i} className="h-10 w-32" />)}</div>}
      </div>
    </div>
  );
}

export function SkFilterBar({ selects = 6, search = true }: { selects?: number; search?: boolean }) {
  return (
    <div className="card mb-4 space-y-3 p-4">
      {search && <div className="flex flex-wrap gap-3"><Skeleton className="h-11 min-w-64 flex-1" /><Skeleton className="h-11 w-28" /><Skeleton className="h-11 w-20" /></div>}
      {selects > 0 && <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">{Array.from({ length: selects }, (_, i) => <div key={i} className="space-y-1.5"><Skeleton className="h-3 w-16" /><Skeleton className="h-10 w-full" /></div>)}</div>}
    </div>
  );
}

export function SkTable({ cols = 6, rows = 10, pager = true }: { cols?: number; rows?: number; pager?: boolean }) {
  return (
    <div className="card overflow-hidden">
      <div className="flex gap-4 bg-muted/50 px-4 py-3">{Array.from({ length: cols }, (_, i) => <Skeleton key={i} className="h-3 flex-1" />)}</div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} className="flex items-center gap-4 px-4 py-3.5">{Array.from({ length: cols }, (_, c) => <Skeleton key={c} className={cn("h-4 flex-1", c === 1 && "max-w-56")} />)}</div>
        ))}
      </div>
      {pager && <div className="flex items-center justify-between border-t border-border px-4 py-3"><Skeleton className="h-4 w-40" /><Skeleton className="h-8 w-48" /></div>}
    </div>
  );
}

export function SkMetrics({ n = 4 }: { n?: number }) {
  return <div className="mb-5 grid grid-cols-2 gap-5 xl:grid-cols-4">{Array.from({ length: n }, (_, i) => <div key={i} className="card space-y-3 p-5"><Skeleton className="h-3 w-24" /><Skeleton className="h-9 w-20" /><Skeleton className="h-3 w-32" /></div>)}</div>;
}

export function SkPanel({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("card p-6", className)}>
      <Skeleton className="h-5 w-48" /><Skeleton className="mt-2 h-3 w-64" />
      <div className="mt-5 space-y-4">{Array.from({ length: rows }, (_, i) => <div key={i} className="flex items-center gap-3"><Skeleton className="h-8 w-8 shrink-0" /><div className="flex-1 space-y-1.5"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/2" /></div></div>)}</div>
    </div>
  );
}

export function SkSection({ fields = 8, className }: { fields?: number; className?: string }) {
  return (
    <div className={cn("card mb-6 overflow-hidden", className)}>
      <div className="border-b border-border px-6 py-4"><Skeleton className="h-5 w-40" /></div>
      <div className="grid gap-x-8 gap-y-5 p-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: fields }, (_, i) => <div key={i} className="space-y-1.5"><Skeleton className="h-3 w-24" /><Skeleton className="h-4 w-40" /></div>)}</div>
    </div>
  );
}

export function SkTabs({ n = 5 }: { n?: number }) {
  return <div className="mb-6 flex gap-1 border-b border-border">{Array.from({ length: n }, (_, i) => <div key={i} className="px-4 py-2.5"><Skeleton className="h-4 w-20" /></div>)}</div>;
}

export function SkForm({ fields = 8 }: { fields?: number }) {
  return (
    <div className="card p-6 sm:p-8">
      <div className="grid gap-6 sm:grid-cols-2">{Array.from({ length: fields }, (_, i) => <div key={i} className="space-y-2"><Skeleton className="h-3 w-28" /><Skeleton className="h-10 w-full" /></div>)}</div>
      <div className="mt-8 flex gap-3"><Skeleton className="h-10 w-32" /><Skeleton className="h-10 w-24" /></div>
    </div>
  );
}

export function SkCards({ n = 6 }: { n?: number }) {
  return <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: n }, (_, i) => <div key={i} className="card space-y-3 p-6"><Skeleton className="h-5 w-3/4" /><Skeleton className="h-3 w-1/2" /><Skeleton className="mt-4 h-3 w-full" /><Skeleton className="h-3 w-5/6" /></div>)}</div>;
}
