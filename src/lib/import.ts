import "server-only";
import ExcelJS from "exceljs";
import { Readable } from "node:stream";
import { db } from "@/lib/db";
import { createTraineeSchema } from "@/lib/validation-trainee";

export const IMPORT_COLUMNS = [
  "firstName", "middleName", "lastName", "nationalIdNo", "gender", "dateOfBirth", "phone", "email", "county", "subCounty",
  "postalAddress", "personWithDisability", "disabilityDetails", "kinName", "kinRelationship", "kinPhone", "institution",
  "course", "level", "yearOfStudy", "admissionNo", "graduationYear", "kraPin", "insurancePolicyNo", "insuranceExpiry",
  "type", "departmentCode", "cohortName", "startDate", "endDate", "monthlyStipend",
] as const;

export const SAMPLE_ROW: Record<string, string> = {
  firstName: "Wanjiru", middleName: "", lastName: "Kamau", nationalIdNo: "34567890", gender: "FEMALE", dateOfBirth: "2002-03-14",
  phone: "0712345678", email: "wanjiru@example.com", county: "Nairobi", subCounty: "Westlands", postalAddress: "P.O. Box 100-00100",
  personWithDisability: "no", disabilityDetails: "", kinName: "Mary Kamau", kinRelationship: "Mother", kinPhone: "0722111222",
  institution: "University of Nairobi", course: "BSc Computer Science", level: "DEGREE", yearOfStudy: "3", admissionNo: "P15/1234/2021",
  graduationYear: "", kraPin: "", insurancePolicyNo: "NITA/2027/0001", insuranceExpiry: "2027-12-31", type: "ATTACHEE", departmentCode: "ICT",
  cohortName: "", startDate: "2027-01-11", endDate: "2027-04-09", monthlyStipend: "",
};

const cellText = (v: ExcelJS.CellValue): string => {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if ("text" in v && typeof v.text === "string") return v.text.trim();
    if ("result" in v && v.result != null) return cellText(v.result as ExcelJS.CellValue);
    return "";
  }
  return String(v).trim();
};

export async function readSheet(buf: Buffer, filename: string): Promise<Record<string, string>[]> {
  const wb = new ExcelJS.Workbook();
  if (filename.toLowerCase().endsWith(".csv")) await wb.csv.read(Readable.from(buf));
  else await wb.xlsx.load(buf as unknown as ArrayBuffer);
  const ws = wb.worksheets[0];
  if (!ws) return [];
  const headers: string[] = [];
  ws.getRow(1).eachCell((c, i) => { headers[i] = cellText(c.value); });
  const rows: Record<string, string>[] = [];
  ws.eachRow((row, n) => {
    if (n === 1) return;
    const rec: Record<string, string> = {};
    headers.forEach((h, i) => { if (h) rec[h] = cellText(row.getCell(i).value); });
    if (Object.values(rec).some(Boolean)) rec.__row = String(n);
    if (rec.__row) rows.push(rec);
  });
  return rows;
}

export type ImportRow = { row: number; ok: boolean; errors: string[]; label: string; data: Record<string, string> };

/** Validates every row against the same schema as manual entry, plus lookups and duplicate checks. */
export async function validateRows(raw: Record<string, string>[]): Promise<ImportRow[]> {
  const [depts, cohorts, existing] = await Promise.all([
    db.department.findMany({ where: { active: true } }), db.cohort.findMany({ where: { status: { not: "CLOSED" } } }),
    db.trainee.findMany({ where: { nationalIdNo: { in: raw.map((r) => r.nationalIdNo).filter(Boolean) } }, select: { nationalIdNo: true } }),
  ]);
  const taken = new Set(existing.map((e) => e.nationalIdNo));
  const seen = new Set<string>();
  return raw.map((r) => {
    const errors: string[] = [];
    const dept = depts.find((d) => d.code.toLowerCase() === (r.departmentCode ?? "").toLowerCase());
    if (!dept) errors.push(`Unknown department code "${r.departmentCode ?? ""}".`);
    const cohort = r.cohortName ? cohorts.find((c) => c.name.toLowerCase() === r.cohortName.toLowerCase()) : undefined;
    if (r.cohortName && !cohort) errors.push(`Unknown or closed cohort "${r.cohortName}".`);
    const input: Record<string, string> = {
      ...r, gender: (r.gender ?? "").toUpperCase(), level: (r.level ?? "").toUpperCase(), type: (r.type ?? "").toUpperCase(),
      personWithDisability: /^(y|yes|true|1|on)$/i.test(r.personWithDisability ?? "") ? "on" : "",
      departmentId: dept?.id ?? "", cohortId: cohort?.id ?? "",
    };
    const parsed = createTraineeSchema.safeParse(input);
    if (!parsed.success) parsed.error.issues.forEach((i) => errors.push(`${i.path.join(".") || "row"}: ${i.message}`));
    const id = r.nationalIdNo;
    if (id && taken.has(id)) errors.push("ID number already registered (duplicate).");
    if (id && seen.has(id)) errors.push("ID number repeated in this file.");
    if (id) seen.add(id);
    return { row: Number(r.__row), ok: errors.length === 0, errors, label: [r.firstName, r.lastName].filter(Boolean).join(" ") || "(blank)", data: input };
  });
}
