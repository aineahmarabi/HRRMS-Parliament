import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export function Panel({ id, title, subtitle, href, hrefLabel = "View all", children, className, flush, action }: {
  id?: string; title: string; subtitle?: string; href?: string; hrefLabel?: string; children: React.ReactNode; className?: string; flush?: boolean; action?: React.ReactNode;
}) {
  return (
    <section id={id} aria-label={title} className={cn("card flex scroll-mt-20 flex-col", className)}>
      <header className="flex items-start justify-between gap-3 px-5 pt-4">
        <div><h2 className="text-sm font-semibold">{title}</h2>{subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}</div>
        {action}
        {href && <Link href={href} className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-primary hover:underline">{hrefLabel}<ArrowUpRight className="h-3.5 w-3.5" aria-hidden /></Link>}
      </header>
      <div className={cn("flex-1", flush ? "pt-3" : "p-5 pt-4")}>{children}</div>
    </section>
  );
}

export function Delta({ value, unit = "", label }: { value: number | null; unit?: string; label: string }) {
  if (value == null) return <span className="text-xs text-muted-foreground">No earlier data</span>;
  const Icon = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : Minus;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <span className={cn("inline-flex items-center gap-0.5 font-medium", value > 0 ? "text-success" : value < 0 ? "text-accent" : "")}>
        <Icon className="h-3.5 w-3.5" aria-hidden />{value > 0 ? "+" : ""}{value}{unit}
      </span>
      {label}
    </span>
  );
}

export function MetricTile({ label, value, suffix, delta, deltaUnit, href }: {
  label: string; value: number | string; suffix?: string; delta: number | null; deltaUnit?: string; href?: string;
}) {
  const body = (
    <div className="flex h-full flex-col p-5">
      <p className="text-[13px] text-muted-foreground">{label}</p>
      <p className="mt-1.5 text-[1.875rem] font-semibold leading-none tracking-tight tabular-nums">{value}{suffix && <span className="ml-0.5 text-lg font-medium text-muted-foreground">{suffix}</span>}</p>
      <div className="mt-3"><Delta value={delta} unit={deltaUnit} label="vs 4 weeks ago" /></div>
    </div>
  );
  return href
    ? <Link href={href} className="card block transition-shadow hover:shadow-pop">{body}</Link>
    : <div className="card">{body}</div>;
}
