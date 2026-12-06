import "server-only";
import type { Prisma } from "@prisma/client";
import type { z } from "zod";
import { parseDate, todayUtc } from "@/lib/format";
import { nextRefNo } from "@/lib/refno";
import type { personSchema, placementSchema } from "@/lib/validation-trainee";

const n = <T,>(v: T | undefined) => (v === undefined ? null : v);

type Person = z.infer<typeof personSchema>;
export function personData(p: Person) {
  return {
    firstName: p.firstName, middleName: n(p.middleName), lastName: p.lastName,
    nationalIdNo: p.nationalIdNo, gender: p.gender, dateOfBirth: parseDate(p.dateOfBirth),
    phone: p.phone, email: n(p.email), county: p.county, subCounty: n(p.subCounty), postalAddress: n(p.postalAddress),
    personWithDisability: p.personWithDisability, disabilityDetails: p.personWithDisability ? n(p.disabilityDetails) : null,
    kinName: p.kinName, kinRelationship: p.kinRelationship, kinPhone: p.kinPhone,
    institution: p.institution, course: p.course, level: p.level,
    yearOfStudy: n(p.yearOfStudy), admissionNo: n(p.admissionNo), graduationYear: n(p.graduationYear),
    kraPin: n(p.kraPin), insurancePolicyNo: n(p.insurancePolicyNo),
    insuranceExpiry: p.insuranceExpiry ? parseDate(p.insuranceExpiry) : null,
    ndaSigned: p.ndaSigned, ndaSignedAt: p.ndaSigned && p.ndaSignedAt ? parseDate(p.ndaSignedAt) : null,
  } satisfies Prisma.TraineeUncheckedUpdateInput;
}

export type PlacementIn = z.infer<typeof placementSchema>;
export function placementStatusFor(start: Date): "UPCOMING" | "ACTIVE" {
  return start <= todayUtc() ? "ACTIVE" : "UPCOMING";
}


export async function createPlacementRow(
  tx: Prisma.TransactionClient, traineeId: string, p: PlacementIn, userId: string, prefix: string,
) {
  const start = parseDate(p.startDate);
  return tx.placement.create({
    data: {
      traineeId, type: p.type, departmentId: p.departmentId, cohortId: n(p.cohortId),
      supervisorUserId: n(p.supervisorUserId), supervisorName: n(p.supervisorName),
      startDate: start, endDate: parseDate(p.endDate), status: placementStatusFor(start),
      monthlyStipend: p.type === "INTERN" ? n(p.monthlyStipend) : null,
      createdById: userId, refNo: await nextRefNo(tx, p.type, start.getUTCFullYear(), prefix),
    },
  });
}

