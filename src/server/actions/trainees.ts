"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { ForbiddenError, isDeptHead, scopedPlacementWhere, scopedTraineeWhere } from "@/lib/permissions";
import { createTraineeSchema, flatten, obj, personSchema, placementSchema } from "@/lib/validation-trainee";
import { nextRefNo } from "@/lib/refno";
import { createPlacementRow, personData, placementStatusFor, type PlacementIn } from "@/lib/trainee-write";
import { getSettings } from "@/lib/settings";
import { parseDate, todayUtc } from "@/lib/format";
import { ENDED_STATUSES } from "@/lib/constants";
import type { FormState } from "@/server/actions/auth";

export type ActionState = (NonNullable<FormState> & { ok?: string; existingId?: string }) | undefined;

const HR = ["HR_OFFICER", "SYSTEM_ADMIN"] as const;

async function validatePlacementRefs(p: PlacementIn): Promise<Record<string, string[]> | null> {
  const errs: Record<string, string[]> = {};
  const dept = await db.department.findUnique({ where: { id: p.departmentId } });
  if (!dept || !dept.active) errs.departmentId = ["Select an active department."];
  if (p.cohortId && !(await db.cohort.findUnique({ where: { id: p.cohortId } }))) errs.cohortId = ["Cohort not found."];
  if (p.supervisorUserId) {
    const s = await db.user.findUnique({ where: { id: p.supervisorUserId } });
    if (!s || !s.active || (s.role === "DEPARTMENT_HEAD" && s.departmentId !== p.departmentId))
      errs.supervisorUserId = ["Supervisor must be an active user of that department."];
  }
  return Object.keys(errs).length ? errs : null;
}

export async function createTraineeAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireRole(...HR);
  const parsed = createTraineeSchema.safeParse(obj(fd));
  if (!parsed.success) return { fieldErrors: flatten(parsed.error), error: "Please correct the highlighted fields." };
  const data = parsed.data;

  const dup = await db.trainee.findUnique({ where: { nationalIdNo: data.nationalIdNo }, select: { id: true, firstName: true, lastName: true } });
  if (dup) {
    return {
      existingId: dup.id,
      fieldErrors: { nationalIdNo: ["This ID number is already registered."] },
      error: `A record already exists for ${dup.firstName} ${dup.lastName}. Open it and add a new placement instead of creating a duplicate.`,
    };
  }
  const refs = await validatePlacementRefs(data);
  if (refs) return { fieldErrors: refs, error: "Please correct the highlighted fields." };

  const { refPrefix } = await getSettings();
  const placement = await db.$transaction(async (tx) => {
    const t = await tx.trainee.create({ data: { ...personData(data), createdById: user.id } as Prisma.TraineeUncheckedCreateInput });
    const pl = await createPlacementRow(tx, t.id, data, user.id, refPrefix);
    return { ...pl, traineeId: t.id };
  });
  await audit({ userId: user.id, action: "CREATE", entity: "Trainee", entityId: placement.traineeId, summary: { refNo: placement.refNo, type: placement.type } });
  redirect(`/trainees/${placement.traineeId}`);
}

export async function updateTraineeAction(id: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireRole(...HR);
  const parsed = personSchema.safeParse(obj(fd));
  if (!parsed.success) return { fieldErrors: flatten(parsed.error), error: "Please correct the highlighted fields." };
  const before = await db.trainee.findFirst({ where: { id, archivedAt: null } });
  if (!before) return { error: "Record not found or archived." };
  const clash = await db.trainee.findFirst({ where: { nationalIdNo: parsed.data.nationalIdNo, NOT: { id } } });
  if (clash) return { fieldErrors: { nationalIdNo: ["Another record already uses this ID number."] }, error: "Please correct the highlighted fields." };

  const data = personData(parsed.data);
  await db.trainee.update({ where: { id }, data });
  const changed = (Object.keys(data) as (keyof typeof data)[]).filter((k) => String(before[k as keyof typeof before] ?? "") !== String(data[k] ?? ""));
  await audit({ userId: user.id, action: "UPDATE", entity: "Trainee", entityId: id, summary: { changedFields: changed } });
  revalidatePath(`/trainees/${id}`);
  redirect(`/trainees/${id}`);
}

export async function addPlacementAction(traineeId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireRole(...HR);
  const parsed = placementSchema.safeParse(obj(fd));
  if (!parsed.success) return { fieldErrors: flatten(parsed.error), error: "Please correct the highlighted fields." };
  const t = await db.trainee.findFirst({ where: { id: traineeId, archivedAt: null }, include: { placements: true } });
  if (!t) return { error: "Record not found." };
  const live = t.placements.find((p) => !(ENDED_STATUSES as readonly string[]).includes(p.status) && p.status !== "COMPLETED" && p.endDate >= parseDate(parsed.data.startDate));
  if (live) return { error: `This person already has a placement (${live.refNo}) that overlaps the new start date. Close or transfer it first.` };
  const refs = await validatePlacementRefs(parsed.data);
  if (refs) return { fieldErrors: refs, error: "Please correct the highlighted fields." };
  const { refPrefix } = await getSettings();
  const pl = await db.$transaction((tx) => createPlacementRow(tx, traineeId, parsed.data, user.id, refPrefix));
  await audit({ userId: user.id, action: "CREATE", entity: "Placement", entityId: pl.id, summary: { traineeId, refNo: pl.refNo, type: pl.type } });
  redirect(`/trainees/${traineeId}?tab=placement`);
}

async function loadPlacementForHr(placementId: string) {
  const p = await db.placement.findFirst({ where: { id: placementId, trainee: { archivedAt: null } } });
  return p;
}

const transferSchema = z.object({ departmentId: z.string().min(1, "Select a department."), effectiveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date."), reason: z.string().trim().min(3, "Give a reason.") });
export async function transferPlacementAction(placementId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireRole(...HR);
  const parsed = transferSchema.safeParse(obj(fd));
  if (!parsed.success) return { fieldErrors: flatten(parsed.error) };
  const old = await loadPlacementForHr(placementId);
  if (!old) return { error: "Placement not found." };
  if (["WITHDRAWN", "TERMINATED", "COMPLETED"].includes(old.status)) return { error: "Only a live placement can be transferred." };
  if (old.departmentId === parsed.data.departmentId) return { fieldErrors: { departmentId: ["Choose a different department."] } };
  const dept = await db.department.findUnique({ where: { id: parsed.data.departmentId } });
  if (!dept?.active) return { fieldErrors: { departmentId: ["Select an active department."] } };
  const eff = parseDate(parsed.data.effectiveDate);
  if (eff <= old.startDate || eff > old.endDate) return { fieldErrors: { effectiveDate: ["Must fall after the start and not after the end of the current placement."] } };

  const { refPrefix } = await getSettings();
  const created = await db.$transaction(async (tx) => {
    await tx.placement.update({ where: { id: old.id }, data: { endDate: eff, exitDate: eff, status: "COMPLETED", exitReason: `Transferred: ${parsed.data.reason}` } });
    return tx.placement.create({
      data: {
        traineeId: old.traineeId, type: old.type, departmentId: parsed.data.departmentId, cohortId: old.cohortId,
        supervisorName: null, startDate: eff, endDate: old.endDate, status: placementStatusFor(eff),
        monthlyStipend: old.monthlyStipend, createdById: user.id,
        refNo: await nextRefNo(tx, old.type, eff.getUTCFullYear(), refPrefix),
      },
    });
  });
  await audit({ userId: user.id, action: "TRANSFER", entity: "Placement", entityId: old.id, summary: { from: old.departmentId, to: parsed.data.departmentId, newPlacement: created.refNo, reason: parsed.data.reason } });
  redirect(`/trainees/${old.traineeId}?tab=placement`);
}

const extendSchema = z.object({ endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date."), reason: z.string().trim().min(3, "Give a reason.") });
export async function extendPlacementAction(placementId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireRole(...HR);
  const parsed = extendSchema.safeParse(obj(fd));
  if (!parsed.success) return { fieldErrors: flatten(parsed.error) };
  const p = await loadPlacementForHr(placementId);
  if (!p) return { error: "Placement not found." };
  if (["WITHDRAWN", "TERMINATED"].includes(p.status)) return { error: "This placement has ended." };
  const end = parseDate(parsed.data.endDate);
  if (end <= p.endDate) return { fieldErrors: { endDate: ["The new end date must be later than the current end date."] } };
  await db.placement.update({ where: { id: p.id }, data: { endDate: end, status: "EXTENDED", exitDate: null } });
  await audit({ userId: user.id, action: "EXTEND", entity: "Placement", entityId: p.id, summary: { from: p.endDate.toISOString().slice(0, 10), to: parsed.data.endDate, reason: parsed.data.reason } });
  redirect(`/trainees/${p.traineeId}?tab=placement`);
}

const exitSchema = z.object({ status: z.enum(["COMPLETED", "WITHDRAWN", "TERMINATED"], { message: "Select an outcome." }), exitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date."), reason: z.string().trim().min(3, "Give a reason / remark.") });
export async function recordExitAction(placementId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireRole(...HR);
  const parsed = exitSchema.safeParse(obj(fd));
  if (!parsed.success) return { fieldErrors: flatten(parsed.error) };
  const p = await loadPlacementForHr(placementId);
  if (!p) return { error: "Placement not found." };
  await db.placement.update({ where: { id: p.id }, data: { status: parsed.data.status, exitDate: parseDate(parsed.data.exitDate), exitReason: parsed.data.reason } });
  await audit({ userId: user.id, action: "EXIT", entity: "Placement", entityId: p.id, summary: { status: parsed.data.status, reason: parsed.data.reason } });
  redirect(`/trainees/${p.traineeId}?tab=placement`);
}

export async function archiveTraineeAction(id: string, restore: boolean) {
  const user = await requireRole(...HR);
  if (restore && user.role !== "SYSTEM_ADMIN") throw new ForbiddenError();
  await db.trainee.update({ where: { id }, data: { archivedAt: restore ? null : new Date() } });
  await audit({ userId: user.id, action: restore ? "RESTORE" : "ARCHIVE", entity: "Trainee", entityId: id });
  revalidatePath("/trainees");
  redirect(restore ? `/trainees/${id}` : "/trainees");
}

const supSchema = z.object({ supervisorUserId: z.string().optional(), supervisorName: z.string().trim().optional() });
export async function assignSupervisorAction(placementId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) throw new ForbiddenError();
  const p = await db.placement.findFirst({ where: { AND: [{ id: placementId }, scopedPlacementWhere(user)] } });
  if (!p) throw new ForbiddenError();
  if (!isDeptHead(user) && !HR.includes(user.role as never)) throw new ForbiddenError();
  const parsed = supSchema.safeParse(obj(fd));
  if (!parsed.success) return { error: "Invalid input." };
  const uid = parsed.data.supervisorUserId || null;
  if (uid) {
    const s = await db.user.findUnique({ where: { id: uid } });
    if (!s?.active || (s.role === "DEPARTMENT_HEAD" && s.departmentId !== p.departmentId)) return { error: "Supervisor must belong to this department." };
  }
  await db.placement.update({ where: { id: p.id }, data: { supervisorUserId: uid, supervisorName: uid ? null : parsed.data.supervisorName || null } });
  await audit({ userId: user.id, action: "ASSIGN_SUPERVISOR", entity: "Placement", entityId: p.id, summary: { supervisorUserId: uid, supervisorName: parsed.data.supervisorName ?? null } });
  revalidatePath(`/trainees/${p.traineeId}`);
  return { ok: "Supervisor updated." };
}

export async function addNoteAction(traineeId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) throw new ForbiddenError();
  const t = await db.trainee.findFirst({ where: { AND: [{ id: traineeId }, scopedTraineeWhere(user)] }, select: { id: true } });
  if (!t) throw new ForbiddenError();
  const body = String(fd.get("body") ?? "").trim();
  if (body.length < 2) return { fieldErrors: { body: ["Write a note."] } };
  if (body.length > 4000) return { fieldErrors: { body: ["Note is too long."] } };
  const note = await db.traineeNote.create({ data: { traineeId, authorId: user.id, body } });
  await audit({ userId: user.id, action: "CREATE", entity: "TraineeNote", entityId: note.id, summary: { traineeId } });
  revalidatePath(`/trainees/${traineeId}`);
  return { ok: "Note added." };
}

export async function setCohortAction(cohortId: string, placementIds: string[]) {
  const user = await requireRole(...HR);
  const cohort = await db.cohort.findUniqueOrThrow({ where: { id: cohortId } });
  const r = await db.placement.updateMany({ where: { id: { in: placementIds }, trainee: { archivedAt: null } }, data: { cohortId } });
  await audit({ userId: user.id, action: "UPDATE", entity: "Cohort", entityId: cohortId, summary: { added: r.count, cohort: cohort.name } });
  revalidatePath(`/cohorts/${cohortId}`);
}
