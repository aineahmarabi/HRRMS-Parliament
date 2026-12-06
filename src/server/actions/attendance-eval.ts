"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireRole } from "@/lib/auth";
import { ForbiddenError, isDeptHead, scopedPlacementWhere } from "@/lib/permissions";
import { flatten, obj } from "@/lib/validation-trainee";
import { score } from "@/lib/validation";
import { monthStart, parseDate, todayUtc } from "@/lib/format";
import type { ActionState } from "@/server/actions/trainees";

const ALL = ["HR_OFFICER", "SYSTEM_ADMIN", "DEPARTMENT_HEAD"] as const;
const STATUSES = ["PRESENT", "ABSENT", "LEAVE", "SICK", "OFF_DUTY"] as const;

/** Entries: { placementId, status, remarks }[] for one department on one date. */
export async function saveAttendanceAction(departmentId: string, date: string, entries: { placementId: string; status: string; remarks: string }[]): Promise<{ ok?: string; error?: string }> {
  const user = await requireRole(...ALL);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Invalid date." };
  const d = parseDate(date);
  if (d > todayUtc()) return { error: "Attendance cannot be recorded for a future date." };
  if (isDeptHead(user) && user.departmentId !== departmentId) throw new ForbiddenError();

  const allowed = await db.placement.findMany({
    where: { AND: [scopedPlacementWhere(user), { departmentId, id: { in: entries.map((e) => e.placementId) }, startDate: { lte: d }, endDate: { gte: d }, status: { in: ["ACTIVE", "EXTENDED", "COMPLETED"] } }] },
    select: { id: true, traineeId: true },
  });
  const byId = new Map(allowed.map((p) => [p.id, p.traineeId]));
  let saved = 0;
  await db.$transaction(async (tx) => {
    for (const e of entries) {
      const traineeId = byId.get(e.placementId);
      if (!traineeId || !(STATUSES as readonly string[]).includes(e.status)) continue;
      await tx.attendanceRecord.upsert({
        where: { placementId_date: { placementId: e.placementId, date: d } },
        update: { status: e.status as never, remarks: e.remarks.trim().slice(0, 300) || null, markedById: user.id },
        create: { placementId: e.placementId, traineeId, date: d, status: e.status as never, remarks: e.remarks.trim().slice(0, 300) || null, markedById: user.id },
      });
      saved++;
    }
  });
  await audit({ userId: user.id, action: "ATTENDANCE", entity: "Department", entityId: departmentId, summary: { date, records: saved } });
  revalidatePath("/attendance");
  return { ok: `Attendance saved for ${saved} trainee${saved === 1 ? "" : "s"}.` };
}

const evalSchema = z.object({
  period: z.enum(["MID_TERM", "FINAL", "MONTHLY"], { message: "Select a period." }),
  periodMonth: z.string().optional(),
  punctuality: z.coerce.number().pipe(score), qualityOfWork: z.coerce.number().pipe(score), initiative: z.coerce.number().pipe(score),
  teamwork: z.coerce.number().pipe(score), communication: z.coerce.number().pipe(score), conduct: z.coerce.number().pipe(score),
  comments: z.string().trim().min(5, "Add overall comments."),
  recommendation: z.enum(["HIGHLY_RECOMMENDED", "RECOMMENDED", "NOT_RECOMMENDED"], { message: "Select a recommendation." }),
}).refine((v) => v.period !== "MONTHLY" || /^\d{4}-\d{2}$/.test(v.periodMonth ?? ""), { path: ["periodMonth"], message: "Select the month being evaluated." });

export async function createEvaluationAction(placementId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireRole(...ALL);
  const parsed = evalSchema.safeParse(obj(fd));
  if (!parsed.success) return { fieldErrors: flatten(parsed.error), error: "Please complete all scores (1–5) and fields." };
  const p = await db.placement.findFirst({ where: { AND: [{ id: placementId }, scopedPlacementWhere(user)] } });
  if (!p) throw new ForbiddenError();
  const v = parsed.data;
  const periodMonth = v.period === "MONTHLY" ? monthStart(parseDate(`${v.periodMonth}-01`)) : null;
  const exists = await db.evaluation.findFirst({ where: { placementId, period: v.period, periodMonth } });
  if (exists) return { error: "An evaluation for this period already exists for this placement." };
  const ev = await db.evaluation.create({
    data: { traineeId: p.traineeId, placementId, evaluatorId: user.id, period: v.period, periodMonth, punctuality: v.punctuality, qualityOfWork: v.qualityOfWork, initiative: v.initiative, teamwork: v.teamwork, communication: v.communication, conduct: v.conduct, comments: v.comments, recommendation: v.recommendation },
  });
  await audit({ userId: user.id, action: "CREATE", entity: "Evaluation", entityId: ev.id, summary: { traineeId: p.traineeId, period: v.period } });
  redirect(`/trainees/${p.traineeId}?tab=evaluations`);
}
