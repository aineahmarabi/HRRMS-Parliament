import { z } from "zod";
import { COUNTIES } from "@/lib/constants";

const opt = (s: z.ZodString) => z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), s.optional());
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date.");
const optDate = z.preprocess((v) => (v === "" || v == null ? undefined : v), date.optional());
const bool = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());
const intOpt = z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), z.number().int().optional());

export const phone = z.string().trim().regex(/^(\+?254|0)?[17]\d{8}$/, "Enter a valid Kenyan phone number (e.g. 0712 345 678).");

export const personSchema = z.object({
  firstName: z.string().trim().min(1, "Required."),
  middleName: opt(z.string().trim()),
  lastName: z.string().trim().min(1, "Required."),
  nationalIdNo: z.string().trim().regex(/^[A-Za-z0-9]{6,12}$/, "Enter a valid ID / passport number."),
  gender: z.enum(["MALE", "FEMALE"], { message: "Select a gender." }),
  dateOfBirth: date.refine((d) => new Date(d) < new Date(), "Date of birth must be in the past."),
  phone,
  email: opt(z.string().trim().toLowerCase().email("Enter a valid email address.")),
  county: z.enum(COUNTIES, { message: "Select a county." }),
  subCounty: opt(z.string().trim()),
  postalAddress: opt(z.string().trim()),
  personWithDisability: bool,
  disabilityDetails: opt(z.string().trim()),
  kinName: z.string().trim().min(2, "Required."),
  kinRelationship: z.string().trim().min(2, "Required."),
  kinPhone: phone,
  institution: z.string().trim().min(2, "Required."),
  course: z.string().trim().min(2, "Required."),
  level: z.enum(["CERTIFICATE", "DIPLOMA", "DEGREE", "MASTERS", "OTHER"], { message: "Select a level." }),
  yearOfStudy: intOpt,
  admissionNo: opt(z.string().trim()),
  graduationYear: intOpt,
  kraPin: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : typeof v === "string" ? v.trim().toUpperCase() : v),
    z.string().regex(/^[AP]\d{9}[A-Z]$/, "KRA PIN looks like A123456789Z.").optional()),
  insurancePolicyNo: opt(z.string().trim()),
  insuranceExpiry: optDate,
  ndaSigned: bool,
  ndaSignedAt: optDate,
}).refine((v) => !v.ndaSigned || !!v.ndaSignedAt, {
  path: ["ndaSignedAt"], message: "Enter the date the NDA was signed.",
});

export const placementSchema = z.object({
  type: z.enum(["INTERN", "ATTACHEE"], { message: "Select a type." }),
  departmentId: z.string().min(1, "Select a department."),
  cohortId: opt(z.string()),
  supervisorUserId: opt(z.string()),
  supervisorName: opt(z.string().trim()),
  startDate: date,
  endDate: date,
  monthlyStipend: z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), z.number().nonnegative().max(1_000_000).optional()),
}).refine((v) => v.endDate >= v.startDate, { path: ["endDate"], message: "End date cannot be before the start date." });

export const createTraineeSchema = personSchema.and(placementSchema);

export function flatten(err: z.ZodError) {
  const out: Record<string, string[]> = {};
  for (const i of err.issues) (out[i.path.join(".") || "_"] ??= []).push(i.message);
  return out;
}
export const obj = (fd: FormData) => Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
