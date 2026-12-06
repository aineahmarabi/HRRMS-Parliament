import { describe, expect, it } from "vitest";
import {
  ForbiddenError, assertRole, scopedDepartmentWhere, scopedPlacementWhere, scopedTraineeWhere,
  type SessionUser,
} from "./permissions";

const base = { name: "T", email: "t@x.go.ke", mustChangePassword: false };
const admin: SessionUser = { ...base, id: "a", role: "SYSTEM_ADMIN", departmentId: null };
const hr: SessionUser = { ...base, id: "h", role: "HR_OFFICER", departmentId: null };
const head: SessionUser = { ...base, id: "d", role: "DEPARTMENT_HEAD", departmentId: "ict" };
const orphanHead: SessionUser = { ...head, departmentId: null };

describe("scopedTraineeWhere", () => {
  it("HR always excludes archived", () => {
    expect(scopedTraineeWhere(hr)).toEqual({ archivedAt: null });
    expect(scopedTraineeWhere(hr, { includeArchived: true })).toEqual({ archivedAt: null });
  });
  it("only admin may include archived", () => {
    expect(scopedTraineeWhere(admin)).toEqual({ archivedAt: null });
    expect(scopedTraineeWhere(admin, { includeArchived: true })).toEqual({});
  });
  it("dept head is restricted to own department and never sees archived", () => {
    expect(scopedTraineeWhere(head, { includeArchived: true })).toEqual({
      AND: [{ archivedAt: null }, { placements: { some: { departmentId: "ict" } } }],
    });
  });
  it("dept head with no department sees nothing", () => {
    expect(scopedTraineeWhere(orphanHead)).toEqual({ id: { in: [] } });
    expect(scopedPlacementWhere(orphanHead)).toEqual({ id: { in: [] } });
    expect(scopedDepartmentWhere(orphanHead)).toEqual({ id: { in: [] } });
  });
});

describe("scopedPlacementWhere / scopedDepartmentWhere", () => {
  it("limits dept heads to their department", () => {
    expect(scopedPlacementWhere(head)).toMatchObject({ departmentId: "ict" });
    expect(scopedDepartmentWhere(head)).toEqual({ id: "ict" });
    expect(scopedDepartmentWhere(hr)).toEqual({});
  });
});

describe("assertRole", () => {
  it("allows listed roles and rejects others", () => {
    expect(() => assertRole(hr, "HR_OFFICER", "SYSTEM_ADMIN")).not.toThrow();
    expect(() => assertRole(head, "HR_OFFICER", "SYSTEM_ADMIN")).toThrow(ForbiddenError);
  });
});
