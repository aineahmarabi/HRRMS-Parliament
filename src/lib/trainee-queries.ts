import "server-only";
import type { Placement, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ENDED_STATUSES } from "@/lib/constants";
import { scopedPlacementWhere, scopedTraineeWhere, type SessionUser } from "@/lib/permissions";
import { notFound } from "next/navigation";

/** Current placement = latest by startDate that is not WITHDRAWN/TERMINATED (falls back to latest overall). */
export function currentPlacement<T extends Pick<Placement, "status" | "startDate">>(placements: T[]): T | undefined {
  const sorted = [...placements].sort((a, b) => b.startDate.getTime() - a.startDate.getTime());
  return sorted.find((p) => !(ENDED_STATUSES as readonly string[]).includes(p.status)) ?? sorted[0];
}

/** Loads a trainee the user may see, or 404s (department heads get 404 for other departments). */
export async function getScopedTrainee(user: SessionUser, id: string) {
  const trainee = await db.trainee.findFirst({
    where: { AND: [{ id }, scopedTraineeWhere(user, { includeArchived: user.role === "SYSTEM_ADMIN" })] },
    include: {
      // department heads only ever see the placements in their own department
      placements: {
        where: user.role === "DEPARTMENT_HEAD" ? { departmentId: user.departmentId ?? "none" } : {},
        orderBy: { startDate: "desc" },
        include: { department: true, cohort: true, supervisor: { select: { id: true, name: true } } },
      },
    },
  });
  if (!trainee) notFound();
  return trainee;
}

export async function getScopedPlacement(user: SessionUser, placementId: string) {
  const p = await db.placement.findFirst({
    where: { AND: [{ id: placementId }, scopedPlacementWhere(user)] },
    include: { trainee: true, department: true },
  });
  if (!p) notFound();
  return p;
}

export type RegisterFilters = {
  q?: string; type?: string; department?: string; house?: string; cohort?: string; status?: string;
  county?: string; gender?: string; pwd?: string; from?: string; to?: string; page?: string; archived?: string;
};

/** Builds the where clause for the register from URL params. Always intersected with the scope. */
export function registerWhere(user: SessionUser, f: RegisterFilters): Prisma.TraineeWhereInput {
  const and: Prisma.TraineeWhereInput[] = [scopedTraineeWhere(user, { includeArchived: f.archived === "1" })];
  const q = f.q?.trim();
  if (q) {
    const c = { contains: q, mode: "insensitive" as const };
    and.push({
      OR: [
        { firstName: c }, { middleName: c }, { lastName: c }, ...(user.role === "DEPARTMENT_HEAD" ? [] : [{ nationalIdNo: c }]), { phone: c }, { email: c },
        { institution: c }, { placements: { some: { refNo: c } } },
        ...q.split(/\s+/).length > 1
          ? [{ AND: q.split(/\s+/).map((w) => ({ OR: [{ firstName: { contains: w, mode: "insensitive" as const } }, { lastName: { contains: w, mode: "insensitive" as const } }, { middleName: { contains: w, mode: "insensitive" as const } }] })) }]
          : [],
      ],
    });
  }
  if (f.county) and.push({ county: f.county });
  if (f.gender) and.push({ gender: f.gender as never });
  if (f.pwd === "1") and.push({ personWithDisability: true });

  const pl: Prisma.PlacementWhereInput = {};
  if (user.role === "DEPARTMENT_HEAD") pl.departmentId = user.departmentId ?? "none";
  if (f.type) pl.type = f.type as never;
  if (f.department && user.role !== "DEPARTMENT_HEAD") pl.departmentId = f.department;
  if (f.house) pl.department = { house: f.house as never };
  if (f.cohort) pl.cohortId = f.cohort;
  if (f.status) pl.status = f.status as never;
  if (f.from) pl.endDate = { gte: new Date(`${f.from}T00:00:00Z`) };
  if (f.to) pl.startDate = { lte: new Date(`${f.to}T00:00:00Z`) };
  if (Object.keys(pl).length) and.push({ placements: { some: pl } });
  return { AND: and };
}
