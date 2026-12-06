import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isHr } from "@/lib/permissions";
import { IMPORT_COLUMNS, SAMPLE_ROW } from "@/lib/import";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword || !isHr(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Trainees");
  ws.addRow([...IMPORT_COLUMNS]).eachCell((c) => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B4F2E" } }; });
  ws.addRow(IMPORT_COLUMNS.map((c) => SAMPLE_ROW[c] ?? ""));
  ws.columns.forEach((c) => { c.width = 18; });
  const help = wb.addWorksheet("Instructions");
  [
    "Delete the sample row before uploading. Keep the header row exactly as is.",
    "gender: MALE or FEMALE.   level: CERTIFICATE, DIPLOMA, DEGREE, MASTERS or OTHER.   type: INTERN or ATTACHEE.",
    "Dates: YYYY-MM-DD.   personWithDisability: yes or no.   departmentCode: the department's code (e.g. ICT).",
    "cohortName (optional): must match an existing, open cohort exactly.   monthlyStipend: interns only, KES.",
  ].forEach((t) => help.addRow([t]));
  help.getColumn(1).width = 120;
  const buf = await wb.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(buf as ArrayBuffer), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": 'attachment; filename="trainee-import-template.xlsx"' } });
}
