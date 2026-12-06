import type { Prisma, Role } from "@prisma/client";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  departmentId: string | null;
  mustChangePassword: boolean;
};

export class ForbiddenError extends Error {
  constructor(message = "You do not have permission to perform this action.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export const isAdmin = (u: SessionUser) => u.role === "SYSTEM_ADMIN";
export const isHr = (u: SessionUser) => u.role === "HR_OFFICER" || u.role === "SYSTEM_ADMIN";
export const isDeptHead = (u: SessionUser) => u.role === "DEPARTMENT_HEAD";

/** Throws ForbiddenError unless the user holds one of the roles. Pure: no I/O. */
export function assertRole(user: SessionUser, ...roles: Role[]): void {
  if (!roles.includes(user.role)) throw new ForbiddenError();
}

/** A department head without a department can see nothing. */
const NOTHING = { id: { in: [] as string[] } };

/**
 * The single source of truth for which trainees a user may see.
 *  - Admin / HR: everyone (non-archived unless an ADMIN explicitly includes archived).
 *  - Dept head: trainees with a placement (current OR past) in their own department.
 */
export function scopedTraineeWhere(
  user: SessionUser,
  opts: { includeArchived?: boolean } = {},
): Prisma.TraineeWhereInput {
  const archived: Prisma.TraineeWhereInput =
    opts.includeArchived && isAdmin(user) ? {} : { archivedAt: null };

  if (isDeptHead(user)) {
    if (!user.departmentId) return NOTHING;
    return { AND: [archived, { placements: { some: { departmentId: user.departmentId } } }] };
  }
  return archived;
}

/** Placements a user may see. Dept heads see only placements in their own department. */
export function scopedPlacementWhere(user: SessionUser): Prisma.PlacementWhereInput {
  if (isDeptHead(user)) {
    if (!user.departmentId) return NOTHING;
    return { departmentId: user.departmentId, trainee: { archivedAt: null } };
  }
  return { trainee: { archivedAt: null } };
}

/** Departments a user may see in lists. */
export function scopedDepartmentWhere(user: SessionUser): Prisma.DepartmentWhereInput {
  if (isDeptHead(user)) return user.departmentId ? { id: user.departmentId } : NOTHING;
  return {};
}

export type NavKey =
  | "dashboard" | "trainees" | "departments" | "cohorts" | "attendance"
  | "evaluations" | "reports" | "admin";

export const NAV_ACCESS: Record<NavKey, Role[]> = {
  dashboard: ["SYSTEM_ADMIN", "HR_OFFICER", "DEPARTMENT_HEAD"],
  trainees: ["SYSTEM_ADMIN", "HR_OFFICER", "DEPARTMENT_HEAD"],
  departments: ["SYSTEM_ADMIN", "HR_OFFICER", "DEPARTMENT_HEAD"],
  cohorts: ["SYSTEM_ADMIN", "HR_OFFICER"],
  attendance: ["SYSTEM_ADMIN", "HR_OFFICER", "DEPARTMENT_HEAD"],
  evaluations: ["SYSTEM_ADMIN", "HR_OFFICER", "DEPARTMENT_HEAD"],
  reports: ["SYSTEM_ADMIN", "HR_OFFICER", "DEPARTMENT_HEAD"],
  admin: ["SYSTEM_ADMIN"],
};
