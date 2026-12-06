"use server";

import crypto from "node:crypto";
import { hashPassword } from "@/lib/password";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireRole } from "@/lib/auth";
import { revokeUserSessions } from "@/lib/revoke";
import { userSchema } from "@/lib/validation";
import { flatten, obj } from "@/lib/validation-trainee";
import { parseDate } from "@/lib/format";
import type { ActionState } from "@/server/actions/trainees";

const ADMIN = ["SYSTEM_ADMIN"] as const;
const HR = ["HR_OFFICER", "SYSTEM_ADMIN"] as const;

/** Readable temporary password (no ambiguous characters), satisfies the password policy. */
function tempPassword() {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ", b = "abcdefghijkmnpqrstuvwxyz", c = "23456789";
  const pick = (s: string, n: number) => Array.from({ length: n }, () => s[crypto.randomInt(s.length)]).join("");
  return `${pick(a, 3)}${pick(b, 5)}-${pick(c, 3)}${pick(a, 1)}${pick(b, 2)}`;
}

// ───────────── Departments ─────────────
const deptSchema = z.object({
  name: z.string().trim().min(3, "Enter the department name."),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,8}$/, "2–8 letters/digits."),
  house: z.enum(["NATIONAL_ASSEMBLY", "SENATE", "PARLIAMENTARY_JOINT_SERVICES"], { message: "Select a house." }),
  directorate: z.string().trim().optional(),
});

export async function saveDepartmentAction(id: string | null, _p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireRole(...ADMIN);
  const parsed = deptSchema.safeParse(obj(fd));
  if (!parsed.success) return { fieldErrors: flatten(parsed.error) };
  const d = parsed.data;
  const clash = await db.department.findFirst({ where: { code: d.code, ...(id ? { NOT: { id } } : {}) } });
  if (clash) return { fieldErrors: { code: ["This code is already in use."] } };
  const data = { name: d.name, code: d.code, house: d.house, directorate: d.directorate || null };
  const row = id ? await db.department.update({ where: { id }, data: { ...data, isSample: false } }) : await db.department.create({ data });
  await audit({ userId: user.id, action: id ? "UPDATE" : "CREATE", entity: "Department", entityId: row.id, summary: { code: d.code } });
  revalidatePath("/departments");
  redirect(`/departments/${row.id}`);
}

export async function toggleDepartmentAction(id: string) {
  const user = await requireRole(...ADMIN);
  const d = await db.department.findUniqueOrThrow({ where: { id } });
  await db.department.update({ where: { id }, data: { active: !d.active } });
  await audit({ userId: user.id, action: d.active ? "DEACTIVATE" : "ACTIVATE", entity: "Department", entityId: id });
  revalidatePath(`/departments/${id}`);
  revalidatePath("/departments");
}

// ───────────── Cohorts ─────────────
const cohortSchema = z.object({
  name: z.string().trim().min(3, "Enter a name."),
  type: z.enum(["INTERN", "ATTACHEE", "MIXED"], { message: "Select a type." }),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a date."),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a date."),
  capacity: z.coerce.number().int().min(1, "Enter a capacity.").max(5000),
  status: z.enum(["PLANNED", "ACTIVE", "CLOSED"]).default("PLANNED"),
  notes: z.string().trim().optional(),
}).refine((v) => v.endDate >= v.startDate, { path: ["endDate"], message: "End date cannot be before the start date." });

export async function saveCohortAction(id: string | null, _p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireRole(...HR);
  const parsed = cohortSchema.safeParse(obj(fd));
  if (!parsed.success) return { fieldErrors: flatten(parsed.error) };
  const c = parsed.data;
  const data = { name: c.name, type: c.type, startDate: parseDate(c.startDate), endDate: parseDate(c.endDate), capacity: c.capacity, status: c.status, notes: c.notes || null };
  const row = id ? await db.cohort.update({ where: { id }, data }) : await db.cohort.create({ data });
  await audit({ userId: user.id, action: id ? "UPDATE" : "CREATE", entity: "Cohort", entityId: row.id, summary: { name: c.name } });
  revalidatePath("/cohorts");
  redirect(`/cohorts/${row.id}`);
}

// ───────────── Users ─────────────
export async function createUserAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireRole(...ADMIN);
  const parsed = userSchema.safeParse(obj(fd));
  if (!parsed.success) return { fieldErrors: flatten(parsed.error) };
  const u = parsed.data;
  if (await db.user.findUnique({ where: { email: u.email } })) return { fieldErrors: { email: ["A user with this email already exists."] } };
  const pwd = tempPassword();
  const row = await db.user.create({
    data: { name: u.name, email: u.email, role: u.role, departmentId: u.role === "DEPARTMENT_HEAD" ? u.departmentId : null, passwordHash: await hashPassword(pwd), mustChangePassword: true },
  });
  await audit({ userId: admin.id, action: "CREATE", entity: "User", entityId: row.id, summary: { role: u.role } });
  revalidatePath("/admin/users");
  return { ok: `User created. Temporary password (shown once — give it to ${u.name} securely): ${pwd}` };
}

export async function updateUserAction(id: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireRole(...ADMIN);
  const parsed = userSchema.safeParse(obj(fd));
  if (!parsed.success) return { fieldErrors: flatten(parsed.error) };
  const u = parsed.data;
  if (id === admin.id && u.role !== "SYSTEM_ADMIN") return { error: "You cannot remove your own administrator role." };
  const clash = await db.user.findFirst({ where: { email: u.email, NOT: { id } } });
  if (clash) return { fieldErrors: { email: ["A user with this email already exists."] } };
  await db.user.update({ where: { id }, data: { name: u.name, email: u.email, role: u.role, departmentId: u.role === "DEPARTMENT_HEAD" ? u.departmentId : null } });
  await revokeUserSessions(id); // role / department changes take effect immediately
  await audit({ userId: admin.id, action: "UPDATE", entity: "User", entityId: id, summary: { role: u.role, departmentId: u.departmentId ?? null } });
  revalidatePath("/admin/users");
  return { ok: "User updated. Their active sessions were ended." };
}

export async function resetPasswordAction(id: string): Promise<{ password?: string; error?: string }> {
  const admin = await requireRole(...ADMIN);
  const pwd = tempPassword();
  await db.user.update({ where: { id }, data: { passwordHash: await hashPassword(pwd), mustChangePassword: true, failedLogins: 0, lockedUntil: null, sessionVersion: { increment: 1 } } });
  await audit({ userId: admin.id, action: "PASSWORD_RESET", entity: "User", entityId: id });
  return { password: pwd };
}

export async function setUserActiveAction(id: string, active: boolean) {
  const admin = await requireRole(...ADMIN);
  if (id === admin.id) throw new Error("You cannot deactivate your own account.");
  await db.user.update({ where: { id }, data: { active, sessionVersion: { increment: 1 } } });
  await audit({ userId: admin.id, action: active ? "ACTIVATE" : "DEACTIVATE", entity: "User", entityId: id });
  revalidatePath("/admin/users");
}

// ───────────── Settings ─────────────
const DOCS = ["NATIONAL_ID","CV","ACADEMIC_CERTIFICATES","INSTITUTION_INTRO_LETTER","INSURANCE","KRA_PIN","GOOD_CONDUCT","NDA","OFFER_LETTER","OTHER"] as const;
export async function saveSettingsAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireRole(...ADMIN);
  const name = String(fd.get("name") ?? "").trim();
  const refPrefix = String(fd.get("refPrefix") ?? "").trim().toUpperCase();
  if (name.length < 3) return { fieldErrors: { name: ["Enter the organisation name."] } };
  if (!/^[A-Z]{2,8}$/.test(refPrefix)) return { fieldErrors: { refPrefix: ["2–8 capital letters."] } };
  const pick = (k: string) => DOCS.filter((d) => fd.getAll(k).includes(d));
  await db.$transaction([
    db.setting.upsert({ where: { key: "organisation" }, update: { value: { name, refPrefix } }, create: { key: "organisation", value: { name, refPrefix } } }),
    db.setting.upsert({ where: { key: "mandatoryDocs" }, update: { value: { INTERN: pick("doc_INTERN"), ATTACHEE: pick("doc_ATTACHEE") } }, create: { key: "mandatoryDocs", value: { INTERN: pick("doc_INTERN"), ATTACHEE: pick("doc_ATTACHEE") } } }),
  ]);
  await audit({ userId: admin.id, action: "UPDATE", entity: "Setting", summary: { refPrefix } });
  revalidatePath("/admin/settings");
  return { ok: "Settings saved." };
}
