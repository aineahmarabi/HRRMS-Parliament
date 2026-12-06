import "server-only";
import { db } from "@/lib/db";
import { scopedPlacementWhere, type SessionUser } from "@/lib/permissions";
import { ATT_LABEL, COHORT_TYPE_LABEL, GENDER_LABEL, HOUSE_LABEL, STATUS_LABEL, TYPE_LABEL } from "@/lib/constants";
import { formatDate, fullName } from "@/lib/format";

export type Report = { slug: string; title: string; description: string; columns: string[]; rows: (string | number)[][]; footnote?: string };
export type ReportParams = { from?: string; to?: string; month?: string };

export const REPORTS = [
  { slug: "headcount", title: "Headcount by department, house, type and status", description: "Placements per department with status breakdown." },
  { slug: "institution", title: "Trainees by institution", description: "Interns and attachees per institution." },
  { slug: "county", title: "Trainees by county", description: "County of residence of trainees (regional balance)." },
  { slug: "gender-pwd", title: "Gender and persons with disability", description: "Affirmative-action breakdown by gender, type and disability." },
  { slug: "cohort", title: "Cohort summary", description: "Capacity, enrolment and outcomes per cohort." },
  { slug: "attendance", title: "Attendance summary", description: "Attendance totals by department for a month." },
  { slug: "ending", title: "Placements ending in a period", description: "Placements whose end date falls within a date range." },
] as const;

const COUNTED = ["UPCOMING", "ACTIVE", "EXTENDED", "COMPLETED"] as const;
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");

export async function buildReport(slug: string, user: SessionUser, params: ReportParams = {}): Promise<Report | null> {
  const meta = REPORTS.find((r) => r.slug === slug);
  if (!meta) return null;
  const scope = scopedPlacementWhere(user);
  const base = { ...meta } as { slug: string; title: string; description: string };

  switch (slug) {
    case "headcount": {
      const ps = await db.placement.findMany({ where: scope, include: { department: true } });
      const key = (p: (typeof ps)[number]) => `${p.department.id}|${p.type}`;
      const groups = new Map<string, typeof ps>();
      ps.forEach((p) => groups.set(key(p), [...(groups.get(key(p)) ?? []), p]));
      const statuses = Object.keys(STATUS_LABEL) as (keyof typeof STATUS_LABEL)[];
      const rows = [...groups.values()]
        .sort((a, b) => a[0].department.name.localeCompare(b[0].department.name) || a[0].type.localeCompare(b[0].type))
        .map((g) => [g[0].department.name, HOUSE_LABEL[g[0].department.house], TYPE_LABEL[g[0].type], ...statuses.map((s) => g.filter((p) => p.status === s).length), g.length]);
      const totals = ["TOTAL", "", "", ...statuses.map((s) => ps.filter((p) => p.status === s).length), ps.length];
      return { ...base, columns: ["Department", "House", "Type", ...statuses.map((s) => STATUS_LABEL[s]), "Total"], rows: [...rows, totals] };
    }
    case "institution": {
      const ps = await db.placement.findMany({ where: { AND: [scope, { status: { in: [...COUNTED] } }] }, include: { trainee: { select: { institution: true } } } });
      const m = new Map<string, [number, number]>();
      ps.forEach((p) => { const v = m.get(p.trainee.institution) ?? [0, 0]; v[p.type === "INTERN" ? 0 : 1]++; m.set(p.trainee.institution, v); });
      const rows = [...m].sort((a, b) => b[1][0] + b[1][1] - (a[1][0] + a[1][1]) || a[0].localeCompare(b[0])).map(([n, [i, a]]) => [n, i, a, i + a]);
      return { ...base, columns: ["Institution", "Interns", "Attachees", "Total"], rows, footnote: "Excludes withdrawn and terminated placements." };
    }
    case "county": {
      const ps = await db.placement.findMany({ where: { AND: [scope, { status: { in: [...COUNTED] } }] }, include: { trainee: { select: { county: true } } } });
      const m = new Map<string, [number, number]>();
      ps.forEach((p) => { const v = m.get(p.trainee.county) ?? [0, 0]; v[p.type === "INTERN" ? 0 : 1]++; m.set(p.trainee.county, v); });
      const rows = [...m].sort((a, b) => b[1][0] + b[1][1] - (a[1][0] + a[1][1]) || a[0].localeCompare(b[0])).map(([n, [i, a]]) => [n, i, a, i + a, pct(i + a, ps.length)]);
      return { ...base, columns: ["County", "Interns", "Attachees", "Total", "Share"], rows, footnote: "Excludes withdrawn and terminated placements." };
    }
    case "gender-pwd": {
      const ps = await db.placement.findMany({ where: { AND: [scope, { status: { in: [...COUNTED] } }] }, include: { trainee: { select: { gender: true, personWithDisability: true } } } });
      const rows: (string | number)[][] = [];
      for (const t of ["INTERN", "ATTACHEE"] as const) {
        const sub = ps.filter((p) => p.type === t);
        for (const g of Object.keys(GENDER_LABEL) as (keyof typeof GENDER_LABEL)[]) {
          const n = sub.filter((p) => p.trainee.gender === g);
          rows.push([TYPE_LABEL[t], GENDER_LABEL[g], n.length, n.filter((p) => p.trainee.personWithDisability).length, pct(n.length, sub.length)]);
        }
      }
      const pwd = ps.filter((p) => p.trainee.personWithDisability).length;
      rows.push(["ALL", "All genders", ps.length, pwd, pct(pwd, ps.length) + " PWD"]);
      return { ...base, columns: ["Type", "Gender", "Count", "Persons with disability", "Share of type"], rows, footnote: "Excludes withdrawn and terminated placements." };
    }
    case "cohort": {
      const cohorts = await db.cohort.findMany({ orderBy: { startDate: "desc" } });
      const ps = await db.placement.findMany({ where: { AND: [scope, { cohortId: { not: null } }] } });
      const rows = cohorts.map((c) => {
        const m = ps.filter((p) => p.cohortId === c.id);
        return [c.name, COHORT_TYPE_LABEL[c.type], `${formatDate(c.startDate)} – ${formatDate(c.endDate)}`, c.capacity, m.length, pct(m.length, c.capacity), m.filter((p) => ["ACTIVE", "EXTENDED"].includes(p.status)).length, m.filter((p) => p.status === "COMPLETED").length];
      });
      return { ...base, columns: ["Cohort", "Type", "Period", "Capacity", "Enrolled", "Fill rate", "Active", "Completed"], rows };
    }
    case "attendance": {
      const month = /^\d{4}-\d{2}$/.test(params.month ?? "") ? params.month! : new Date().toISOString().slice(0, 7);
      const from = new Date(`${month}-01T00:00:00Z`), to = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 1));
      const recs = await db.attendanceRecord.findMany({ where: { date: { gte: from, lt: to }, placement: scope }, include: { placement: { include: { department: true } } } });
      const m = new Map<string, typeof recs>();
      recs.forEach((r) => m.set(r.placement.department.name, [...(m.get(r.placement.department.name) ?? []), r]));
      const keys = Object.keys(ATT_LABEL) as (keyof typeof ATT_LABEL)[];
      const rows = [...m].sort((a, b) => a[0].localeCompare(b[0])).map(([d, rs]) => {
        const worked = rs.length - rs.filter((r) => r.status === "OFF_DUTY").length;
        return [d, ...keys.map((k) => rs.filter((r) => r.status === k).length), pct(rs.filter((r) => r.status === "PRESENT").length, worked)];
      });
      return { ...base, title: `${meta.title} — ${month}`, columns: ["Department", ...keys.map((k) => ATT_LABEL[k]), "Attendance rate"], rows };
    }
    case "ending": {
      const from = params.from ? new Date(`${params.from}T00:00:00Z`) : new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
      const to = params.to ? new Date(`${params.to}T00:00:00Z`) : new Date(from.getTime() + 30 * 86_400_000);
      const ps = await db.placement.findMany({
        where: { AND: [scope, { endDate: { gte: from, lte: to }, status: { in: ["ACTIVE", "EXTENDED", "UPCOMING"] } }] },
        include: { trainee: true, department: true }, orderBy: { endDate: "asc" },
      });
      return { ...base, title: `${meta.title} (${formatDate(from)} – ${formatDate(to)})`, columns: ["Ref. no.", "Name", "Type", "Department", "Start", "End", "Status"],
        rows: ps.map((p) => [p.refNo, fullName(p.trainee), TYPE_LABEL[p.type], p.department.name, formatDate(p.startDate), formatDate(p.endDate), STATUS_LABEL[p.status]]) };
    }
  }
  return null;
}
