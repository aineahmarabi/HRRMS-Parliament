import "server-only";
import { db } from "@/lib/db";
import { todayUtc } from "@/lib/format";

export async function formOptions() {
  const [depts, cohorts, sups] = await Promise.all([
    db.department.findMany({ where: { active: true }, orderBy: [{ house: "asc" }, { name: "asc" }], select: { id: true, name: true, house: true } }),
    db.cohort.findMany({ where: { status: { not: "CLOSED" } }, orderBy: { startDate: "desc" }, select: { id: true, name: true } }),
    db.user.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true, department: { select: { name: true } } } }),
  ]);
  return { depts, cohorts, supervisors: sups.map((s) => ({ id: s.id, name: s.name, departmentName: s.department?.name ?? null })) };
}

/** UPCOMING placements whose start date has arrived become ACTIVE. Completion stays a deliberate HR action. */
export async function syncPlacementStatuses() {
  await db.placement.updateMany({
    where: { status: "UPCOMING", startDate: { lte: todayUtc() }, trainee: { archivedAt: null } },
    data: { status: "ACTIVE" },
  });
}
