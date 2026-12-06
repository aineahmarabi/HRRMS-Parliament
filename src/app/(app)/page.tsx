import Link from "next/link";
import { CalendarCheck, CheckCircle2, FileWarning, Plus, ShieldAlert, UserX, ClipboardCheck, BarChart3, Users, type LucideIcon } from "lucide-react";
import { MetricTile, Panel } from "@/components/dashboard/widgets";
import { Timeline, type TimelineDay } from "@/components/dashboard/Timeline";
import { ButtonLink } from "@/components/ui/Button";
import { Empty } from "@/components/ui/Section";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isDeptHead, isHr, scopedPlacementWhere } from "@/lib/permissions";
import { syncPlacementStatuses } from "@/lib/options";
import { getSettings } from "@/lib/settings";
import { LIVE_STATUSES } from "@/lib/constants";
import { formatDate, fullName, todayUtc } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata = { title: "Dashboard" };
const DAY = 86_400_000;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

type Attention = { key: string; traineeId: string; name: string; reason: string; Icon: LucideIcon; critical?: boolean; action: string; href: string };

export default async function DashboardPage() {
  const user = await requireUser();
  await syncPlacementStatuses();
  const scope = scopedPlacementWhere(user);
  const hr = isHr(user);
  const today = todayUtc();
  const in7 = new Date(today.getTime() + 7 * DAY), in30 = new Date(today.getTime() + 30 * DAY);
  const monthEnd = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0));
  const liveNow = ["ACTIVE", "EXTENDED"] as const;

  const [all, settings, attendance, cohorts, livePl, upcomingSoon, dept] = await Promise.all([
    db.placement.findMany({ where: scope, select: { id: true, type: true, status: true, startDate: true, endDate: true, department: { select: { name: true, id: true } } } }),
    getSettings(),
    db.attendanceRecord.findMany({ where: { placement: scope, date: { gte: new Date(today.getTime() - 56 * DAY), lt: today } }, select: { date: true, status: true } }),
    hr ? db.cohort.findMany({ where: { status: { in: ["ACTIVE", "PLANNED"] } }, orderBy: { startDate: "asc" }, take: 4, include: { _count: { select: { placements: true } } } }) : Promise.resolve([]),
    db.placement.findMany({
      where: { ...scope, status: { in: [...LIVE_STATUSES] } },
      select: {
        id: true, type: true, status: true, startDate: true, endDate: true, refNo: true, supervisorUserId: true, supervisorName: true,
        department: { select: { name: true } },
        evaluations: { where: { period: "FINAL" }, select: { id: true } },
        trainee: { select: { id: true, firstName: true, middleName: true, lastName: true, insuranceExpiry: true, documents: { select: { type: true } } } },
      },
    }),
    db.placement.findMany({ where: { ...scope, status: "UPCOMING", startDate: { gte: today, lte: in7 }, supervisorUserId: null, supervisorName: null }, select: { id: true, startDate: true, trainee: { select: { id: true, firstName: true, middleName: true, lastName: true } } } }),
    user.departmentId ? db.department.findUnique({ where: { id: user.departmentId }, select: { name: true } }) : null,
  ]);

  /* ───── headline numbers ───── */
  const live = all.filter((p) => (liveNow as readonly string[]).includes(p.status));
  const interns = live.filter((p) => p.type === "INTERN").length, attachees = live.length - interns;
  const deptsWith = new Set(live.map((p) => p.department.name)).size;
  const endingMonth = live.filter((p) => p.endDate >= today && p.endDate <= monthEnd).length;

  /* ───── change vs 4 weeks ago ───── */
  const weekEnds = Array.from({ length: 8 }, (_, i) => new Date(today.getTime() - (7 - i) * 7 * DAY));
  const onDate = (d: Date, type?: string) => all.filter((p) => p.status !== "WITHDRAWN" && p.status !== "TERMINATED" && p.startDate <= d && p.endDate >= d && (!type || p.type === type)).length;
  const series = { all: weekEnds.map((d) => onDate(d)), intern: weekEnds.map((d) => onDate(d, "INTERN")), attachee: weekEnds.map((d) => onDate(d, "ATTACHEE")) };
  series.all[7] = live.length; series.intern[7] = interns; series.attachee[7] = attachees;
  const delta = (s: number[]) => s[7] - s[3];

  const byDay = new Map<string, { p: number; t: number }>();
  attendance.forEach((a) => {
    if (a.status === "OFF_DUTY") return;
    const k = iso(a.date); const v = byDay.get(k) ?? { p: 0, t: 0 }; v.t++; if (a.status === "PRESENT") v.p++; byDay.set(k, v);
  });
  const days = [...byDay].sort((a, b) => a[0].localeCompare(b[0]));
  const rate = (arr: typeof days) => (arr.length ? Math.round((arr.reduce((s, [, v]) => s + v.p, 0) / Math.max(1, arr.reduce((s, [, v]) => s + v.t, 0))) * 100) : null);
  const attNow = rate(days.slice(-10)), attPrev = days.length > 10 ? rate(days.slice(-20, -10)) : null;

  /* ───── department chart: top 8 + Others ───── */
  const byDept = new Map<string, { id: string; i: number; a: number }>();
  live.forEach((p) => { const v = byDept.get(p.department.name) ?? { id: p.department.id, i: 0, a: 0 }; if (p.type === "INTERN") v.i++; else v.a++; byDept.set(p.department.name, v); });
  const ranked = [...byDept].sort((a, b) => b[1].i + b[1].a - (a[1].i + a[1].a));
  const top = ranked.slice(0, 8).map(([label, v]) => ({ label, interns: v.i, attachees: v.a, href: hr ? `/trainees?department=${v.id}&status=ACTIVE` : undefined }));
  const rest = ranked.slice(8);
  if (rest.length) top.push({ label: `Others (${rest.length})`, interns: rest.reduce((s, [, v]) => s + v.i, 0), attachees: rest.reduce((s, [, v]) => s + v.a, 0), href: undefined });

  /* ───── needs attention ───── */
  const items: Attention[] = [];
  const dl = (d: Date) => Math.max(0, Math.round((d.getTime() - today.getTime()) / DAY));
  for (const p of livePl) {
    const t = p.trainee, name = fullName(t);
    if ((liveNow as readonly string[]).includes(p.status) && p.endDate >= today && p.endDate <= in7 && p.evaluations.length === 0)
      items.push({ key: `e${p.id}`, traineeId: t.id, name, Icon: ClipboardCheck, critical: true, reason: `Ends ${dl(p.endDate) === 0 ? "today" : `in ${plural(dl(p.endDate), "day")}`} with no final evaluation`, action: "Add evaluation", href: `/trainees/${t.id}/evaluations/new?p=${p.id}` });
    if (t.insuranceExpiry && t.insuranceExpiry <= in30)
      items.push({ key: `i${p.id}`, traineeId: t.id, name, Icon: ShieldAlert, critical: t.insuranceExpiry < today, reason: t.insuranceExpiry < today ? `Insurance expired ${formatDate(t.insuranceExpiry)}` : `Insurance expires ${formatDate(t.insuranceExpiry)}`, action: hr ? "Update insurance" : "View record", href: hr ? `/trainees/${t.id}/edit` : `/trainees/${t.id}` });
  }
  for (const p of upcomingSoon)
    items.push({ key: `s${p.id}`, traineeId: p.trainee.id, name: fullName(p.trainee), Icon: UserX, reason: `Starts ${formatDate(p.startDate)} with no supervisor`, action: "Assign supervisor", href: `/trainees/${p.trainee.id}` });
  let missingCount = 0;
  for (const p of livePl) {
    const have = new Set(p.trainee.documents.map((d) => d.type));
    const n = settings.mandatoryDocs[p.type].filter((x) => !have.has(x)).length;
    if (n > 0) { missingCount++; items.push({ key: `d${p.id}`, traineeId: p.trainee.id, name: fullName(p.trainee), Icon: FileWarning, reason: `Missing ${plural(n, "mandatory document")}`, action: hr ? "Upload documents" : "View record", href: `/trainees/${p.trainee.id}${hr ? "?tab=documents" : ""}` }); }
  }
  items.sort((a, b) => Number(!!b.critical) - Number(!!a.critical)); // stable: critical first
  const shown = items.slice(0, 5);

  /* ───── 30-day timeline ───── */
  const evByDay = new Map<string, TimelineDay["events"]>();
  const push = (d: Date, e: TimelineDay["events"][number]) => { const k = iso(d); evByDay.set(k, [...(evByDay.get(k) ?? []), e]); };
  for (const p of livePl) {
    const base = { name: fullName(p.trainee), traineeId: p.trainee.id, dept: p.department.name };
    if (p.startDate >= today && p.startDate <= in30) push(p.startDate, { kind: "start", ...base });
    if (p.endDate >= today && p.endDate <= in30) push(p.endDate, { kind: "end", ...base });
  }
  const timeline: TimelineDay[] = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(today.getTime() + i * DAY), dow = d.getUTCDay();
    return { iso: iso(d), dow: d.toLocaleDateString("en-GB", { weekday: "narrow", timeZone: "UTC" }), day: d.getUTCDate(), month: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }), weekend: dow === 0 || dow === 6, today: i === 0, events: evByDay.get(iso(d)) ?? [] };
  });

  /* ───── header ───── */
  const hour = Number(new Date().toLocaleString("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Nairobi" }));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const dateLine = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" });
  const scopeLine = isDeptHead(user) ? (dept?.name ?? "Your department") : "All departments";
  const link = "font-semibold text-foreground underline decoration-gold decoration-2 underline-offset-4 transition-colors hover:text-primary";

  return (
    <div className="space-y-5">
      {/* Hero: one plain-English sentence, every figure is a link */}
      <section aria-label="Summary" className="card relative overflow-hidden">
        <div aria-hidden className="h-0.5 w-full bg-gold/70" />
        <div className="flex flex-wrap items-start justify-between gap-6 p-6 sm:p-8">
          <div className="max-w-3xl">
            <p className="text-xs text-muted-foreground">{dateLine} · {scopeLine}</p>
            <h1 className="mt-1 text-sm font-medium text-muted-foreground">{greeting}, {user.name.split(" ")[0]}</h1>
            {live.length === 0 && endingMonth === 0 ? (
              <p className="mt-3 text-2xl font-medium leading-snug tracking-tight sm:text-[1.75rem]">No trainees are on placement right now.</p>
            ) : (
              <p className="mt-3 text-2xl font-medium leading-snug tracking-tight sm:text-[1.75rem] sm:leading-snug">
                <Link href="/trainees?status=ACTIVE" className={link}>{plural(live.length, "trainee")}</Link> {live.length === 1 ? "is" : "are"} on placement across{" "}
                <Link href={hr ? "/departments" : "/trainees"} className={link}>{plural(deptsWith, "department")}</Link>.{" "}
                <Link href={`/reports/ending?from=${iso(today)}&to=${iso(monthEnd)}`} className={link}>{endingMonth}</Link> finish{endingMonth === 1 ? "es" : ""} this month
                {missingCount > 0 ? <>, and <a href="#attention" className={link}>{plural(missingCount, "record")}</a> {missingCount === 1 ? "is" : "are"} missing documents.</> : <>, and every record has its documents.</>}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {hr && <ButtonLink href="/trainees/new" variant="primary"><Plus className="h-4 w-4" aria-hidden /> Register trainee</ButtonLink>}
            <ButtonLink href="/attendance"><CalendarCheck className="h-4 w-4" aria-hidden /> Mark attendance</ButtonLink>
            <ButtonLink href="/trainees"><Users className="h-4 w-4" aria-hidden /> Register</ButtonLink>
            {hr && <ButtonLink href="/reports"><BarChart3 className="h-4 w-4" aria-hidden /> Reports</ButtonLink>}
          </div>
        </div>
      </section>

      <section aria-label="Key figures" className="grid grid-cols-2 gap-5 xl:grid-cols-4">
        <MetricTile label="On placement" value={live.length} delta={delta(series.all)} href="/trainees?status=ACTIVE" />
        <MetricTile label="Interns" value={interns} delta={delta(series.intern)} href="/trainees?type=INTERN&status=ACTIVE" />
        <MetricTile label="Attachees" value={attachees} delta={delta(series.attachee)} href="/trainees?type=ATTACHEE&status=ACTIVE" />
        <MetricTile label="Attendance (10 days)" value={attNow ?? "—"} suffix={attNow == null ? undefined : "%"} delta={attNow != null && attPrev != null ? attNow - attPrev : null} deltaUnit=" pts" href="/attendance/summary" />
      </section>

      <div className="grid gap-5 lg:grid-cols-5">
        {hr && (
          <Panel title="Live placements by department" subtitle="Interns and attachees currently on placement" className="lg:col-span-3" href="/departments" hrefLabel="All departments">
            {top.length === 0 ? <Empty>No live placements yet.</Empty> : (
              <table className="w-full text-left text-[13px]">
                <thead className="text-xs text-muted-foreground"><tr><th scope="col" className="pb-2 font-medium">Department</th><th scope="col" className="pb-2 text-right font-medium">Interns</th><th scope="col" className="pb-2 text-right font-medium">Attachees</th><th scope="col" className="pb-2 text-right font-medium">Total</th></tr></thead>
                <tbody>{top.map((r) => (
                  <tr key={r.label} className="border-t border-border/70"><td className="py-2.5 pr-3">{r.href ? <Link href={r.href} className="hover:text-primary hover:underline">{r.label}</Link> : r.label}</td><td className="py-2.5 text-right tabular-nums text-muted-foreground">{r.interns}</td><td className="py-2.5 text-right tabular-nums text-muted-foreground">{r.attachees}</td><td className="py-2.5 text-right font-semibold tabular-nums">{r.interns + r.attachees}</td></tr>
                ))}</tbody>
              </table>
            )}
          </Panel>
        )}
        <Panel id="attention" title="Needs attention" subtitle={items.length ? `${plural(items.length, "item")} to review` : undefined} className={hr ? "lg:col-span-2" : "lg:col-span-5"} flush>
          {shown.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-success-soft text-success"><CheckCircle2 className="h-5 w-5" aria-hidden /></span>
              <p className="mt-3 text-sm font-medium">You&apos;re all caught up</p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">No endings without evaluations, missing documents, expiring insurance or unsupervised starts.</p>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-border/70">
                {shown.map((it) => (
                  <li key={it.key} className="flex items-center gap-3 px-5 py-3">
                    <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", it.critical ? "bg-accent-soft text-accent" : "bg-muted text-muted-foreground")}><it.Icon className="h-4 w-4" aria-hidden /></span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/trainees/${it.traineeId}`} className="block truncate text-[13px] font-medium hover:text-primary hover:underline">{it.name}</Link>
                      <p className="truncate text-xs text-muted-foreground">{it.reason}</p>
                    </div>
                    <Link href={it.href} className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-primary-soft">{it.action}</Link>
                  </li>
                ))}
              </ul>
              {items.length > shown.length && <p className="border-t border-border/70 px-5 py-3 text-xs text-muted-foreground">+ {items.length - shown.length} more. Resolve these to see the rest.</p>}
            </>
          )}
        </Panel>
      </div>

      <Panel title="Next 30 days" subtitle="Placement starts and ends. Select a day to see who." href="/reports/ending" hrefLabel="Ending report">
        <Timeline days={timeline} />
      </Panel>

      {hr && (
        <Panel title="Cohort progress" subtitle="Places filled against capacity" href="/cohorts" hrefLabel="All cohorts">
          {cohorts.length === 0 ? <Empty>No active cohorts.</Empty> : (
            <ul className="grid gap-x-10 gap-y-5 md:grid-cols-2">
              {cohorts.map((c) => {
                const pct = Math.min(100, Math.round((c._count.placements / Math.max(c.capacity, 1)) * 100));
                return (
                  <li key={c.id}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-3">
                      <Link href={`/cohorts/${c.id}`} className="truncate text-[13px] font-medium hover:text-primary hover:underline">{c.name}</Link>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{c._count.placements} / {c.capacity}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{pct}% filled · {formatDate(c.startDate)} – {formatDate(c.endDate)}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      )}
    </div>
  );
}
