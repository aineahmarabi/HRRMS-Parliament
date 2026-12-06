import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { buildReport } from "@/lib/reports";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const { slug } = await params;
  const sp = new URL(req.url).searchParams;
  const report = await buildReport(slug, user, { from: sp.get("from") ?? undefined, to: sp.get("to") ?? undefined, month: sp.get("month") ?? undefined });
  if (!report) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const wb = new ExcelJS.Workbook();
  wb.creator = "Parliament of Kenya HRMS";
  const ws = wb.addWorksheet(report.slug.slice(0, 30));
  ws.addRow(["PARLIAMENT OF KENYA — Parliamentary Service Commission"]).font = { bold: true, size: 13, color: { argb: "FF0B4F2E" } };
  ws.addRow([report.title]).font = { bold: true };
  ws.addRow([`Generated ${new Date().toLocaleString("en-GB")} by ${user.name}`]).font = { italic: true, size: 9 };
  ws.addRow([]);
  const head = ws.addRow(report.columns);
  head.eachCell((c) => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B4F2E" } }; });
  report.rows.forEach((r) => ws.addRow(r));
  ws.columns.forEach((c, i) => { c.width = Math.max(12, Math.min(40, Math.max(String(report.columns[i] ?? "").length, ...report.rows.map((r) => String(r[i] ?? "").length)) + 2)); });
  if (report.footnote) { ws.addRow([]); ws.addRow([report.footnote]).font = { italic: true, size: 9 }; }
  const buf = await wb.xlsx.writeBuffer();

  await audit({ userId: user.id, action: "EXPORT", entity: "Report", entityId: slug, summary: { rows: report.rows.length } });
  return new NextResponse(new Uint8Array(buf as ArrayBuffer), {
    headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="parliament-${slug}-${new Date().toISOString().slice(0, 10)}.xlsx"`, "Cache-Control": "private, no-store" },
  });
}
