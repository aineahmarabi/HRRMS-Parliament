import Link from "next/link";
import { Download, ShieldAlert, ShieldCheck } from "lucide-react";
import { AdminTabs } from "@/components/admin/AdminTabs";
import { PageHeader } from "@/components/layout/Breadcrumbs";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";
import { FilterSelect } from "@/components/ui/Select";
import { Empty } from "@/components/ui/Section";
import { ACTIONS, CATEGORY_LABEL, ENTITY_LABEL, SENSITIVE_ACTIONS, describeAction, type AuditCategory } from "@/lib/audit-catalog";
import { PAGE_SIZES, auditWhere, pageSize, resolveTargets, summaryPairs, type AuditFilters } from "@/lib/audit-query";
import { requireRolePage } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/constants";
import { db } from "@/lib/db";
import { cn, maskEmail } from "@/lib/utils";

export const metadata = { title: "Audit log" };

const TZ = "Africa/Nairobi";
const when = (d: Date) => ({
  date: d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: TZ }),
  time: d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: TZ }),
});
const ago = (d: Date) => {
  const s = Math.max(0, Math.round((Date.now() - d.getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
};
const ANON = new Set(["LOGIN_FAILED", "LOGIN_BLOCKED"]);
const RANGES = [["24h", "Last 24 hours"], ["7d", "Last 7 days"], ["30d", "Last 30 days"], ["", "All time"]] as const;

export default async function AuditPage({ searchParams }: { searchParams: Promise<AuditFilters> }) {
  await requireRolePage("SYSTEM_ADMIN");
  const f = await searchParams;
  const size = pageSize(f);
  const page = Math.max(1, Number(f.page) || 1);
  const where = auditWhere(f);

  const hour = 3_600_000, now = Date.now();
  const since = (h: number) => ({ createdAt: { gte: new Date(now - h * hour) } });
  const [total, logs, users, today, failed, sensitive, actors] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * size, take: size, include: { user: { select: { id: true, name: true, email: true, role: true } } } }),
    db.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.auditLog.count({ where: since(24) }),
    db.auditLog.count({ where: { ...since(168), action: { in: ["LOGIN_FAILED", "LOGIN_BLOCKED"] } } }),
    db.auditLog.count({ where: { ...since(168), action: { in: SENSITIVE_ACTIONS.filter((a) => !["LOGIN_FAILED", "LOGIN_BLOCKED", "PASSWORD_CHANGE", "PASSWORD_RESET"].includes(a)) } } }),
    db.auditLog.groupBy({ by: ["userId"], where: { ...since(168), userId: { not: null } } }),
  ]);
  const { target, deptName } = await resolveTargets(logs);

  const params: Record<string, string | undefined> = { ...f, page: undefined };
  const href = (over: Partial<AuditFilters>) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...f, ...over, page: undefined })) if (v) sp.set(k, v);
    const s = sp.toString();
    return s ? `/admin/audit?${s}` : "/admin/audit";
  };
  const exportHref = `/api/export/audit?${new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString()}`;
  const activeRange = f.range ?? (f.from || f.to ? "custom" : "");
  const filtered = Object.entries(f).some(([k, v]) => v && k !== "page" && k !== "size");

  const stats = [
    { label: "Events, last 24 hours", value: today, to: href({ range: "24h", sensitive: undefined }) },
    { label: "Failed sign-ins, 7 days", value: failed, warn: failed > 0, to: href({ range: "7d", action: "LOGIN_FAILED" }) },
    { label: "Sensitive actions, 7 days", value: sensitive, to: href({ range: "7d", sensitive: "1" }) },
    { label: "Active users, 7 days", value: actors.length, to: href({ range: "7d" }) },
  ];
  const inputCls = "field";

  return (
    <>
      <PageHeader title="Administration" crumbs={[{ label: "Dashboard", href: "/" }, { label: "Administration" }, { label: "Audit log" }]}
        description="A permanent record of who signed in, what they changed, which personal data they opened and what they exported (Data Protection Act, 2019). Entries cannot be edited or deleted from the application." />
      <AdminTabs active="audit" />

      <section aria-label="Activity summary" className="mb-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.to} className="card block p-4 transition-shadow hover:shadow-pop">
            <p className="text-[13px] text-muted-foreground">{s.label}</p>
            <p className={cn("mt-1.5 text-2xl font-semibold tabular-nums tracking-tight", s.warn && "text-accent")}>{s.value.toLocaleString()}</p>
          </Link>
        ))}
      </section>

      <form method="get" className="card mb-5 space-y-4 p-4" aria-label="Filter audit log">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Quick date range">
          {RANGES.map(([v, l]) => (
            <Link key={l} href={href({ range: v || undefined, from: undefined, to: undefined })} aria-current={activeRange === v ? "true" : undefined}
              className={cn("rounded-full px-3 py-1 text-[13px] font-medium transition-colors", activeRange === v ? "bg-primary text-primary-foreground" : "bg-muted text-foreground/80 hover:bg-black/10")}>{l}</Link>
          ))}
          <Link href={href({ sensitive: f.sensitive === "1" ? undefined : "1" })} aria-pressed={f.sensitive === "1"}
            className={cn("ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium transition-colors", f.sensitive === "1" ? "bg-accent-soft text-accent" : "bg-muted text-foreground/80 hover:bg-black/10")}>
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden /> Sensitive events only
          </Link>
        </div>

        <div className="grid gap-3 md:grid-cols-12">
          <label className="text-[13px] font-medium md:col-span-5">Search
            <input type="search" name="q" defaultValue={f.q} placeholder="User, email, IP address, record ID or trainee ID" className={cn(inputCls, "mt-1")} />
          </label>
          <label className="text-[13px] font-medium md:col-span-3">From
            <input type="date" name="from" defaultValue={f.range ? "" : f.from} className={cn(inputCls, "mt-1")} />
          </label>
          <label className="text-[13px] font-medium md:col-span-3">To
            <input type="date" name="to" defaultValue={f.range ? "" : f.to} className={cn(inputCls, "mt-1")} />
          </label>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <FilterSelect name="user" label="User" defaultValue={f.user ?? ""} options={[{ value: "none", label: "Not signed in (anonymous)" }, ...users.map((u) => ({ value: u.id, label: u.name }))]} />
          <FilterSelect name="category" label="Category" defaultValue={f.category ?? ""} options={Object.entries(CATEGORY_LABEL).map(([value, label]) => ({ value, label }))} />
          <FilterSelect name="action" label="Event" defaultValue={f.action ?? ""} options={Object.entries(ACTIONS).map(([value, d]) => ({ value, label: d.label }))} />
          <FilterSelect name="entity" label="Record type" defaultValue={f.entity ?? ""} options={Object.entries(ENTITY_LABEL).map(([value, label]) => ({ value, label }))} />
          <label className="min-w-40 flex-1 text-[13px] font-medium">IP address
            <input name="ip" defaultValue={f.ip} placeholder="e.g. 41.80." className={cn(inputCls, "mt-1")} />
          </label>
          {f.sensitive && <input type="hidden" name="sensitive" value={f.sensitive} />}
          {f.entityId && <input type="hidden" name="entityId" value={f.entityId} />}
          <div className="flex gap-2">
            <button className={buttonClass("primary")}>Apply</button>
            <Link href="/admin/audit" className={buttonClass("secondary")}>Reset</Link>
          </div>
        </div>
        {f.entityId && (
          <p className="flex items-center gap-2 text-[13px]"><Badge tone="info" dot={false}>Record history</Badge> Showing everything that touched record <span className="font-mono text-xs">{f.entityId}</span>.
            <Link href={href({ entityId: undefined })} className="font-medium text-primary hover:underline">Clear</Link></p>
        )}
      </form>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted-foreground" aria-live="polite">
          <span className="font-semibold text-foreground">{total.toLocaleString()}</span> event{total === 1 ? "" : "s"}{filtered ? " match your filters" : " recorded"} · times shown in East Africa Time
        </p>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 text-[13px]" role="group" aria-label="Rows per page">
            <span className="text-muted-foreground">Rows</span>
            {PAGE_SIZES.map((n) => <Link key={n} href={href({ size: String(n) })} aria-current={size === n ? "true" : undefined} className={cn("rounded-md px-2 py-1 font-medium", size === n ? "bg-black/10" : "text-muted-foreground hover:bg-black/5")}>{n}</Link>)}
          </div>
          <a href={exportHref} className={buttonClass("secondary", "sm")}><Download className="h-4 w-4" aria-hidden /> Export CSV</a>
        </div>
      </div>

      <section aria-label="Audit events" className="card overflow-hidden">
        <div className="hidden grid-cols-[9.5rem_minmax(0,1.1fr)_minmax(0,1.5fr)_minmax(0,1.3fr)_7rem] gap-4 border-b border-border bg-muted/50 px-4 py-2.5 text-xs font-medium text-muted-foreground lg:grid">
          <span>When</span><span>User</span><span>Event</span><span>Record</span><span>IP address</span>
        </div>
        {logs.length === 0 ? <Empty>{filtered ? "No events match these filters." : "Nothing has been recorded yet."}</Empty> : (
          <ul className="divide-y divide-border/70">
            {logs.map((l) => {
              const d = describeAction(l.action, l.entity), t = target(l), w = when(l.createdAt), pairs = summaryPairs(l.summary, deptName);
              const tone = d.tone ?? "neutral";
              return (
                <li key={l.id}>
                  <details className="group">
                    <summary className="grid cursor-pointer list-none grid-cols-2 items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-muted/40 group-open:bg-muted/40 lg:grid-cols-[9.5rem_minmax(0,1.1fr)_minmax(0,1.5fr)_minmax(0,1.3fr)_7rem] [&::-webkit-details-marker]:hidden">
                      <span className="text-xs"><span className="block font-medium tabular-nums">{w.date}</span><span className="block tabular-nums text-muted-foreground" title={l.createdAt.toISOString()}>{w.time} · {ago(l.createdAt)}</span></span>
                      <span className="min-w-0 text-[13px]">{l.user ? <><span className="block truncate font-medium">{l.user.name}</span><span className="block truncate text-xs text-muted-foreground">{ROLE_LABEL[l.user.role]}</span></> : <span className="text-muted-foreground">{ANON.has(l.action) ? "Not signed in" : "Deleted account"}</span>}</span>
                      <span className="col-span-2 flex min-w-0 flex-wrap items-center gap-2 lg:col-span-1">
                        <Badge tone={tone}>{d.label}</Badge>
                        {d.sensitive && <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-accent" aria-label="Sensitive event" />}
                      </span>
                      <span className="col-span-2 min-w-0 truncate text-[13px] lg:col-span-1">{t ? (t.href ? <span className="text-primary">{t.label}</span> : t.label) : <span className="text-muted-foreground">{l.entity}</span>}</span>
                      <span className="hidden font-mono text-xs text-muted-foreground lg:block">{l.ip ?? "—"}</span>
                    </summary>
                    <div className="grid gap-6 border-t border-border/70 bg-muted/30 px-4 py-4 text-[13px] md:grid-cols-2">
                      <dl className="space-y-2">
                        <Row k="Event">{d.label} <span className="font-mono text-xs text-muted-foreground">({l.action})</span></Row>
                        <Row k="Category">{CATEGORY_LABEL[d.category as AuditCategory]}</Row>
                        <Row k="Timestamp"><span className="tabular-nums">{w.date} {w.time}</span> <span className="text-xs text-muted-foreground">EAT</span><br /><span className="font-mono text-xs text-muted-foreground">{l.createdAt.toISOString()}</span></Row>
                        <Row k="Done by">{l.user ? <>{l.user.name}<br /><span className="text-xs text-muted-foreground">{maskEmail(l.user.email)} · {ROLE_LABEL[l.user.role]}</span></> : <span className="text-muted-foreground">{ANON.has(l.action) ? "Not signed in" : "Account since deleted"}{typeof (l.summary as Record<string, unknown> | null)?.email === "string" ? ` (tried ${maskEmail((l.summary as Record<string, string>).email)})` : ""}</span>}</Row>
                        <Row k="IP address"><span className="font-mono text-xs">{l.ip ?? "Unknown"}</span></Row>
                        <Row k="Event ID"><span className="font-mono text-xs">{l.id}</span></Row>
                      </dl>
                      <div className="space-y-3">
                        <dl className="space-y-2">
                          <Row k="Record">{t ? (t.href ? <Link href={t.href} className="font-medium text-primary hover:underline">{t.label}</Link> : t.label) : "—"}<br /><span className="text-xs text-muted-foreground">{ENTITY_LABEL[l.entity] ?? l.entity}{l.entityId ? <> · <span className="font-mono">{l.entityId}</span></> : null}</span></Row>
                          {pairs.length > 0 && <Row k="Details"><ul className="space-y-0.5">{pairs.map(([k, v]) => <li key={k}><span className="text-muted-foreground">{k}:</span> {v}</li>)}</ul></Row>}
                        </dl>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium">
                          {l.entityId && <Link href={href({ entityId: l.entityId, user: undefined, range: undefined })} className="text-primary hover:underline">All activity on this record</Link>}
                          {l.user && <Link href={href({ user: l.user.id, entityId: undefined })} className="text-primary hover:underline">All activity by this user</Link>}
                          {l.ip && <Link href={href({ ip: l.ip })} className="text-primary hover:underline">All activity from this IP</Link>}
                        </div>
                        {l.summary != null && <details className="text-xs"><summary className="cursor-pointer text-muted-foreground hover:text-foreground">Raw data</summary><pre className="scroll-thin mt-2 max-h-48 overflow-auto rounded-lg bg-surface p-3 font-mono text-[11px] shadow-card">{JSON.stringify(l.summary, (k, v) => (k === "email" && typeof v === "string" && v.includes("@") ? maskEmail(v) : v), 2)}</pre></details>}
                      </div>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination page={page} pages={Math.ceil(total / size)} total={total} params={{ ...params, page: undefined }} basePath="/admin/audit" />
      </section>

      <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
        <span>Passwords, password hashes and document contents are never written to this log. Exporting this log is itself recorded.</span>
      </p>
    </>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return <div className="grid grid-cols-[6.5rem_1fr] gap-3"><dt className="text-xs font-medium text-muted-foreground">{k}</dt><dd className="min-w-0 break-words">{children}</dd></div>;
}
