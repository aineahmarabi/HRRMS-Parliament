import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { CATEGORY_LABEL, describeAction } from "@/lib/audit-catalog";
import { auditWhere, resolveTargets, summaryPairs, type AuditFilters } from "@/lib/audit-query";
import { db } from "@/lib/db";
import { maskEmail } from "@/lib/utils";

const MAX_ROWS = 10_000;
const KEYS: (keyof AuditFilters)[] = ["q", "user", "action", "entity", "category", "sensitive", "range", "from", "to", "entityId", "ip"];

/** CSV cells starting with = + - @ are executed as formulas by Excel, so neutralise them. */
const cell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};
const eat = (d: Date) => d.toLocaleString("sv-SE", { timeZone: "Africa/Nairobi" }).replace(" ", "T") + "+03:00";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword || user.role !== "SYSTEM_ADMIN") return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const sp = new URL(req.url).searchParams;
  const f: AuditFilters = {};
  for (const k of KEYS) { const v = sp.get(k); if (v) f[k] = v; }
  const where = auditWhere(f);

  const [total, logs] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, take: MAX_ROWS, include: { user: { select: { name: true, email: true, role: true } } } }),
  ]);
  const { target, deptName } = await resolveTargets(logs);
  const head = ["Time (EAT)", "User", "Email", "Role", "Action code", "Event", "Category", "Entity", "Entity ID", "Record", "IP address", "Detail"];
  const lines = [head.map(cell).join(",")];
  for (const l of logs) {
    const d = describeAction(l.action, l.entity), t = target(l);
    lines.push([
      eat(l.createdAt), l.user?.name ?? "", l.user?.email ? maskEmail(l.user.email) : "", l.user?.role ?? "", l.action, d.label, CATEGORY_LABEL[d.category], l.entity, l.entityId ?? "",
      t?.label ?? "", l.ip ?? "", summaryPairs(l.summary, deptName).map(([k, v]) => `${k}: ${v}`).join("; "),
    ].map(cell).join(","));
  }
  if (total > logs.length) lines.push(cell(`Export limited to the newest ${MAX_ROWS.toLocaleString()} of ${total.toLocaleString()} matching events. Narrow the date range to export the rest.`));

  await audit({ userId: user.id, action: "EXPORT", entity: "Report", entityId: "audit-log", summary: { rows: logs.length, filters: JSON.stringify(f) } });
  return new NextResponse("\uFEFF" + lines.join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="audit-log-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" },
  });
}
