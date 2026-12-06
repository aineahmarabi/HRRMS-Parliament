import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { maskEmail } from "@/lib/utils";
import { ACTIONS, CATEGORY_LABEL, SENSITIVE_ACTIONS, actionsInCategory, entitiesInCategory, type AuditCategory } from "@/lib/audit-catalog";

export type AuditFilters = {
  q?: string; user?: string; action?: string; entity?: string; category?: string; sensitive?: string;
  range?: string; from?: string; to?: string; entityId?: string; ip?: string; size?: string; page?: string;
};

const TZ = "+03:00"; // Africa/Nairobi, no DST
const HOUR = 3_600_000;
const isDate = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
export const nairobiDay = (s: string) => new Date(`${s}T00:00:00${TZ}`);

/** Resolves the date window. Presets win over custom dates. */
export function dateWindow(f: AuditFilters, now = new Date()): { gte?: Date; lt?: Date } {
  if (f.range === "24h") return { gte: new Date(now.getTime() - 24 * HOUR) };
  if (f.range === "7d") return { gte: new Date(now.getTime() - 7 * 24 * HOUR) };
  if (f.range === "30d") return { gte: new Date(now.getTime() - 30 * 24 * HOUR) };
  return {
    ...(isDate(f.from) ? { gte: nairobiDay(f.from!) } : {}),
    ...(isDate(f.to) ? { lt: new Date(nairobiDay(f.to!).getTime() + 24 * HOUR) } : {}),
  };
}

export function auditWhere(f: AuditFilters): Prisma.AuditLogWhereInput {
  const and: Prisma.AuditLogWhereInput[] = [];
  const win = dateWindow(f);
  if (win.gte || win.lt) and.push({ createdAt: win });
  if (f.user === "none") and.push({ userId: null });
  else if (f.user) and.push({ userId: f.user });
  if (f.action) and.push({ action: f.action });
  if (f.entity) and.push({ entity: f.entity });
  if (f.entityId) and.push({ OR: [{ entityId: f.entityId }, { summary: { path: ["traineeId"], equals: f.entityId } }] });
  if (f.ip) and.push({ ip: { contains: f.ip.trim() } });
  if (f.category && f.category in CATEGORY_LABEL) {
    const cat = f.category as AuditCategory;
    const actions = actionsInCategory(cat), entities = entitiesInCategory(cat);
    and.push({ OR: [{ action: { in: actions } }, { action: { in: ["CREATE", "UPDATE"] }, entity: { in: entities } }] });
  }
  if (f.sensitive === "1") and.push({ OR: [{ action: { in: SENSITIVE_ACTIONS } }, { action: { in: ["CREATE", "UPDATE"] }, entity: { in: ["User", "Setting"] } }] });
  const q = f.q?.trim();
  if (q) {
    const c = { contains: q, mode: "insensitive" as const };
    and.push({ OR: [
      { entityId: q }, { ip: c }, { action: c }, { entity: c },
      { user: { is: { OR: [{ name: c }, { email: c }] } } },
      { summary: { path: ["traineeId"], equals: q } },
      { summary: { path: ["email"], string_contains: q.toLowerCase() } },
    ] });
  }
  return and.length ? { AND: and } : {};
}

export const PAGE_SIZES = [25, 50, 100] as const;
export const pageSize = (f: AuditFilters) => (PAGE_SIZES as readonly number[]).includes(Number(f.size)) ? Number(f.size) : 50;

export const KNOWN_ACTIONS = Object.keys(ACTIONS);

/** What a log row points at, resolved to something a person can read and open. */
export type Target = { label: string; href?: string };
type Row = { entity: string; entityId: string | null; summary: unknown };
const asObj = (s: unknown): Record<string, unknown> => (s && typeof s === "object" && !Array.isArray(s) ? (s as Record<string, unknown>) : {});

export async function resolveTargets(rows: Row[]) {
  const traineeIds = new Set<string>(), placementIds = new Set<string>(), deptIds = new Set<string>(), userIds = new Set<string>(), cohortIds = new Set<string>(), docIds = new Set<string>();
  for (const r of rows) {
    const s = asObj(r.summary);
    if (typeof s.traineeId === "string") traineeIds.add(s.traineeId);
    if (r.entityId) {
      if (r.entity === "Trainee") traineeIds.add(r.entityId);
      else if (r.entity === "Placement") placementIds.add(r.entityId);
      else if (r.entity === "Department") deptIds.add(r.entityId);
      else if (r.entity === "User") userIds.add(r.entityId);
      else if (r.entity === "Cohort") cohortIds.add(r.entityId);
      else if (r.entity === "TraineeDocument") docIds.add(r.entityId);
    }
    for (const k of ["from", "to", "departmentId"]) if (typeof s[k] === "string" && !/^\d{4}-/.test(s[k] as string)) deptIds.add(s[k] as string);
  }
  const [placements, docs] = await Promise.all([
    placementIds.size ? db.placement.findMany({ where: { id: { in: [...placementIds] } }, select: { id: true, refNo: true, traineeId: true } }) : [],
    docIds.size ? db.traineeDocument.findMany({ where: { id: { in: [...docIds] } }, select: { id: true, traineeId: true, type: true } }) : [],
  ]);
  placements.forEach((p) => traineeIds.add(p.traineeId)); docs.forEach((d) => traineeIds.add(d.traineeId));
  const [trainees, depts, users, cohorts] = await Promise.all([
    traineeIds.size ? db.trainee.findMany({ where: { id: { in: [...traineeIds] } }, select: { id: true, firstName: true, middleName: true, lastName: true } }) : [],
    deptIds.size ? db.department.findMany({ where: { id: { in: [...deptIds] } }, select: { id: true, name: true } }) : [],
    userIds.size ? db.user.findMany({ where: { id: { in: [...userIds] } }, select: { id: true, name: true } }) : [],
    cohortIds.size ? db.cohort.findMany({ where: { id: { in: [...cohortIds] } }, select: { id: true, name: true } }) : [],
  ]);
  const name = new Map(trainees.map((t) => [t.id, [t.firstName, t.middleName, t.lastName].filter(Boolean).join(" ")]));
  const pl = new Map(placements.map((p) => [p.id, p])), dc = new Map(docs.map((d) => [d.id, d]));
  const dn = new Map(depts.map((d) => [d.id, d.name])), un = new Map(users.map((u) => [u.id, u.name])), cn = new Map(cohorts.map((c) => [c.id, c.name]));

  const target = (r: Row): Target | null => {
    const s = asObj(r.summary), id = r.entityId;
    const trainee = (tid?: string | null, suffix = "") => (tid ? { label: `${name.get(tid) ?? "Removed trainee"}${suffix}`, href: name.has(tid) ? `/trainees/${tid}` : undefined } : null);
    switch (r.entity) {
      case "Trainee": return trainee(id);
      case "TraineeNote": case "Evaluation": return trainee(typeof s.traineeId === "string" ? s.traineeId : null, r.entity === "Evaluation" ? " (evaluation)" : " (note)");
      case "Placement": { const p = id ? pl.get(id) : undefined; return p ? { label: `${name.get(p.traineeId) ?? "Trainee"} · ${p.refNo}`, href: `/trainees/${p.traineeId}` } : trainee(typeof s.traineeId === "string" ? s.traineeId : null); }
      case "TraineeDocument": { const d = id ? dc.get(id) : undefined; return trainee(d?.traineeId ?? (typeof s.traineeId === "string" ? (s.traineeId as string) : null), " (document)"); }
      case "Department": return id ? { label: dn.get(id) ?? "Department", href: dn.has(id) ? `/departments/${id}` : undefined } : null;
      case "User": return id ? { label: un.get(id) ?? "Deleted account" } : typeof s.email === "string" ? { label: `Attempted: ${s.email.includes("@") ? maskEmail(s.email) : s.email}` } : null;
      case "Cohort": return id ? { label: cn.get(id) ?? "Cohort", href: cn.has(id) ? `/cohorts/${id}` : undefined } : null;
      case "Report": return id === "audit-log" ? { label: "Audit log export" } : id ? { label: `Report: ${id}`, href: `/reports/${id}` } : null;
      case "Setting": return { label: "System settings", href: "/admin/settings" };
      default: return id ? { label: id } : null;
    }
  };
  return { target, deptName: (id: string) => dn.get(id) };
}

const KEY_LABEL: Record<string, string> = {
  refNo: "Reference", type: "Type", status: "Status", reason: "Reason", role: "Role", code: "Code", name: "Name", period: "Period", date: "Date",
  records: "Records", rows: "Rows", size: "Size", docType: "Document type", kind: "Kind", created: "Created", skipped: "Skipped",
  added: "Added", cohort: "Cohort", from: "From", to: "To", refPrefix: "Reference prefix", email: "Email", changedFields: "Changed fields",
  attempts: "Attempts", supervisorName: "Supervisor", newPlacement: "New placement", newRefNo: "New reference",
};
const HIDE = new Set(["traineeId", "departmentId", "supervisorUserId", "userAgent"]);

/** Turns a summary object into label/value pairs a person can read. */
export function summaryPairs(summary: unknown, deptName: (id: string) => string | undefined): [string, string][] {
  const s = asObj(summary), out: [string, string][] = [];
  for (const [k, v] of Object.entries(s)) {
    if (HIDE.has(k) || v === null || v === undefined || v === "") continue;
    let val = Array.isArray(v) ? v.join(", ") : typeof v === "object" ? JSON.stringify(v) : String(v);
    if (typeof v === "string" && deptName(v)) val = deptName(v)!;
    if (k === "email" && typeof v === "string" && v.includes("@")) val = maskEmail(v);
    if (k === "size" && typeof v === "number") val = v > 1_048_576 ? `${(v / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(v / 1024))} KB`;
    out.push([KEY_LABEL[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()), val]);
  }
  return out;
}
