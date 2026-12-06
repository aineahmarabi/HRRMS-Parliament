import { cn } from "@/lib/utils";
import { STATUS_LABEL, TYPE_LABEL } from "@/lib/constants";

export type Tone = "success" | "attention" | "critical" | "info" | "neutral";
const TONE: Record<Tone, { box: string; dot: string }> = {
  success: { box: "bg-success-soft text-success", dot: "bg-success" },
  attention: { box: "bg-warning-soft text-warning", dot: "bg-gold" },
  critical: { box: "bg-accent-soft text-accent", dot: "bg-accent" },
  info: { box: "bg-info-soft text-info", dot: "bg-info" },
  neutral: { box: "bg-neutral-soft text-neutral", dot: "bg-neutral/60" },
};

/** Soft-filled badge with a 6px status dot. No borders. */
export function Badge({ tone = "neutral", dot = true, children, className }: { tone?: Tone; dot?: boolean; children: React.ReactNode; className?: string }) {
  const t = TONE[tone];
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium", t.box, className)}>
      {dot && <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", t.dot)} />}
      {children}
    </span>
  );
}

const STATUS_TONE: Record<string, Tone> = {
  ACTIVE: "success", EXTENDED: "attention", UPCOMING: "info", COMPLETED: "neutral", WITHDRAWN: "neutral", TERMINATED: "critical",
};

export function StatusBadge({ status }: { status: keyof typeof STATUS_LABEL | string }) {
  return <Badge tone={STATUS_TONE[status] ?? "neutral"}>{STATUS_LABEL[status as keyof typeof STATUS_LABEL] ?? status}</Badge>;
}

/** Type is plain neutral text with no dot, so colour is kept for status. */
export function TypeBadge({ type }: { type: keyof typeof TYPE_LABEL }) {
  return <Badge tone="neutral" dot={false}>{TYPE_LABEL[type]}</Badge>;
}

export function Pill({ children, tone = "muted" }: { children: React.ReactNode; tone?: "muted" | "warn" | "ok" | "bad" }) {
  const map = { muted: "neutral", warn: "attention", ok: "success", bad: "critical" } as const;
  return <Badge tone={map[tone]} dot={false}>{children}</Badge>;
}
