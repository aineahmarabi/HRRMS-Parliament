import { cn } from "@/lib/utils";

export function Section({ title, children, actions, className }: { title: string; children: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <section className={cn("card mb-6", className)}>
      <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        {actions}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function DL({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt className="text-xs font-medium text-muted-foreground">{k}</dt>
          <dd className="mt-0.5 text-sm">{v || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-6 py-10 text-center text-sm text-muted-foreground">{children}</p>;
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "ok" | "bad"; children: React.ReactNode }) {
  const t = { info: "border-gold/50 bg-gold-soft", warn: "border-warning/40 bg-warning-soft", ok: "border-primary/30 bg-primary-soft", bad: "border-danger/40 bg-accent-soft text-danger" }[tone];
  return <div role={tone === "bad" ? "alert" : "status"} className={cn("mb-4 rounded border px-4 py-3 text-sm", t)}>{children}</div>;
}
